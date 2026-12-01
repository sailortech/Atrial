"""Aviso de quem está esperando demais na fila (limite por prioridade)."""

from datetime import datetime, timedelta

import pytest

import app as modulo_app
from app import LIMITES_INICIAIS, LimiteDeEspera, espera_longa, limites_de_espera

AGORA = datetime(2026, 11, 18, 10, 0)


@pytest.fixture(autouse=True)
def relogio_parado(monkeypatch):
    """Todos os testes daqui rodam às 10h de 18/11 (relógio fixo)."""
    monkeypatch.setattr(modulo_app, "agora", lambda: AGORA)


def ha(minutos):
    return AGORA - timedelta(minutes=minutos)


@pytest.mark.parametrize("prioridade, limite", LIMITES_INICIAIS.items())
def test_passou_do_limite_da_prioridade(criar_paciente, prioridade, limite):
    no_limite = criar_paciente("No limite", prioridade=prioridade, chegada=ha(limite))
    passou = criar_paciente("Passou", prioridade=prioridade, chegada=ha(limite + 1))

    assert espera_longa(no_limite) is False   # exatamente no limite: ainda não
    assert espera_longa(passou) is True


def test_urgente_tem_limite_mais_curto_que_normal(criar_paciente):
    urgente = criar_paciente("Urgente", prioridade="Urgente", chegada=ha(15))
    normal = criar_paciente("Normal", prioridade="Normal", chegada=ha(15))

    assert espera_longa(urgente) is True
    assert espera_longa(normal) is False


def test_quem_ja_foi_chamado_nao_esta_mais_esperando(criar_paciente):
    chamado = criar_paciente("Chamado", status="Em atendimento",
                             chegada=ha(90), chamado_em=ha(5))

    assert espera_longa(chamado) is False


def test_paciente_antigo_sem_chegada(criar_paciente):
    assert espera_longa(criar_paciente("Antigo", chegada=None)) is False


def test_api_marca_quem_passou_do_limite(cliente, criar_paciente):
    criar_paciente("Ana", chegada=ha(45))
    criar_paciente("Bruno", chegada=ha(5))

    fila = {p["nome"]: p for p in cliente.get("/api/pacientes").get_json()["fila"]}

    assert fila["Ana"]["espera_longa"] is True
    assert fila["Ana"]["limite_de_espera"] == 30
    assert fila["Ana"]["esperando_ha"] == "45 min"   # o mesmo relógio da conta
    assert fila["Bruno"]["espera_longa"] is False


# ---------- Limites editáveis (tela Configurações) ----------

def test_sem_nada_salvo_valem_os_de_fabrica(app):
    assert limites_de_espera() == {"Normal": 30, "Preferencial": 20, "Urgente": 10}


def test_o_que_foi_salvo_vale_e_o_resto_e_de_fabrica(app):
    modulo_app.db.session.add(LimiteDeEspera(prioridade="Normal", minutos=45))
    modulo_app.db.session.commit()

    assert limites_de_espera() == {"Normal": 45, "Preferencial": 20, "Urgente": 10}


def test_api_le_os_limites_na_ordem_da_tela(cliente_admin):
    dados = cliente_admin.get("/api/limites-de-espera").get_json()

    assert dados["limites"] == [
        {"prioridade": "Urgente", "minutos": 10},
        {"prioridade": "Preferencial", "minutos": 20},
        {"prioridade": "Normal", "minutos": 30},
    ]
    assert dados["maximo"] == 600


def test_api_salva_e_a_fila_usa_o_limite_novo(cliente_admin, cliente, criar_paciente):
    criar_paciente("Ana", chegada=ha(40))  # Normal: passou dos 30 de fábrica
    assert cliente.get("/api/pacientes").get_json()["fila"][0]["espera_longa"] is True

    resposta = cliente_admin.put("/api/limites-de-espera",
                                 json={"Urgente": 5, "Preferencial": 15, "Normal": 60})

    assert resposta.status_code == 200
    assert resposta.get_json()["limites"][2] == {"prioridade": "Normal", "minutos": 60}
    ana = cliente.get("/api/pacientes").get_json()["fila"][0]
    assert ana["espera_longa"] is False       # 40 min < 60: não está mais atrasada
    assert ana["limite_de_espera"] == 60


def test_salvar_de_novo_atualiza_sem_duplicar(cliente_admin):
    for normal in (40, 50):
        cliente_admin.put("/api/limites-de-espera",
                          json={"Urgente": 10, "Preferencial": 20, "Normal": normal})

    assert LimiteDeEspera.query.count() == 3
    assert limites_de_espera()["Normal"] == 50


@pytest.mark.parametrize("valor", [0, -5, 601, 12.5, "30", None, True])
def test_valor_invalido_e_recusado_por_campo(cliente_admin, valor):
    resposta = cliente_admin.put("/api/limites-de-espera",
                                 json={"Urgente": 10, "Preferencial": 20, "Normal": valor})

    assert resposta.status_code == 422
    assert list(resposta.get_json()["erros"]) == ["Normal"]   # só o campo errado


def test_com_um_campo_errado_nada_e_salvo(cliente_admin):
    cliente_admin.put("/api/limites-de-espera",
                      json={"Urgente": 3, "Preferencial": 20, "Normal": 0})

    assert LimiteDeEspera.query.count() == 0           # nem o Urgente (que estava certo)
    assert limites_de_espera()["Urgente"] == 10


def test_campo_faltando_e_recusado(cliente_admin):
    resposta = cliente_admin.put("/api/limites-de-espera", json={"Urgente": 10})

    assert set(resposta.get_json()["erros"]) == {"Preferencial", "Normal"}
