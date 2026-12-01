"""Senha de atendimento ("N012"): dada no cadastro, chamada na TV.

(Não confundir com test_senhas.py, que é da senha de LOGIN.)
"""

from datetime import datetime, timedelta

import pytest

import app as modulo_app
from app import Paciente, proxima_senha

HOJE = datetime(2026, 11, 18, 10, 0)
ONTEM = HOJE - timedelta(days=1)


@pytest.fixture
def relogio(monkeypatch):
    """Todos os cadastros "acontecem" às 10h de 18/11."""
    monkeypatch.setattr(modulo_app, "agora", lambda: HOJE)


@pytest.fixture
def cadastrar(cliente, cpfs):
    """cadastrar("Ana", "Urgente") -> a senha que o cadastro devolveu.
    Cada paciente com um CPF diferente (o cadastro recusa repetidos)."""
    def cadastrar(nome, prioridade="Normal"):
        resposta = cliente.post("/api/pacientes", json={
            "nome": nome, "nascimento": "1990-01-01", "cpf": next(cpfs),
            "prioridade": prioridade, "telefone": "", "email": "", "observacoes": "",
        })
        assert resposta.status_code == 201, resposta.get_json()
        return resposta.get_json()["senha"]
    return cadastrar


def test_uma_sequencia_por_prioridade(cadastrar, relogio):
    senhas = [
        cadastrar("Ana"),
        cadastrar("Bruno", "Urgente"),
        cadastrar("Carla"),
        cadastrar("Davi", "Preferencial"),
        cadastrar("Edu", "Urgente"),
    ]

    assert senhas == ["N001", "U001", "N002", "P001", "U002"]


def test_a_numeracao_recomeca_a_cada_dia(cadastrar, relogio, criar_paciente):
    criar_paciente("De ontem", chegada=ONTEM, senha="N037")

    assert cadastrar("Ana") == "N001"


def test_excluir_um_paciente_nao_faz_a_senha_repetir(relogio, criar_paciente):
    criar_paciente("Primeiro", chegada=HOJE, senha="N001")
    terceiro = criar_paciente("Terceiro", chegada=HOJE, senha="N003")  # o N002 foi excluído

    assert proxima_senha("Normal", HOJE) == "N004"   # e não "N003" de novo
    assert terceiro.senha == "N003"


def test_pacientes_antigos_sem_senha_nao_atrapalham(cadastrar, relogio, criar_paciente):
    criar_paciente("Antigo", chegada=HOJE, senha=None)

    assert cadastrar("Ana") == "N001"


def test_editar_a_prioridade_mantem_a_senha(cliente, cadastrar, relogio):
    cadastrar("Ana")
    ana = Paciente.query.one()

    resposta = cliente.put(f"/api/pacientes/{ana.id}", json={
        "nome": "Ana", "nascimento": "1990-01-01", "cpf": ana.cpf,
        "prioridade": "Urgente", "telefone": "", "email": "", "observacoes": "",
    })

    assert resposta.status_code == 200
    assert Paciente.query.one().senha == "N001"   # é o papel que ela tem na mão


# ---------- Onde a senha aparece ----------

def test_lista_de_pacientes_traz_a_senha(cliente, cadastrar, relogio):
    cadastrar("Ana Lima")

    assert cliente.get("/api/pacientes").get_json()["fila"][0]["senha"] == "N001"


def test_painel_chama_pela_senha(cliente, cliente_anonimo, relogio, criar_paciente):
    criar_paciente("Ana Lima", status="Em atendimento", chegada=HOJE, senha="U004",
                   chamado_em=HOJE, local="Triagem")

    atual = cliente_anonimo.get("/painel/dados").get_json()["atual"]

    assert atual["senha"] == "U004"
    assert atual["nome"] == "Ana L."


@pytest.mark.parametrize("digitado", ["N012", "n12", "N 12", " n012 "])
def test_busca_pela_senha(cliente, criar_paciente, digitado):
    criar_paciente("Ana", senha="N012")
    criar_paciente("Bruno", senha="N120")
    criar_paciente("Carla", cpf="11144477735", senha="P001")

    fila = cliente.get(f"/api/pacientes?q={digitado}").get_json()["fila"]

    assert [p["nome"] for p in fila] == ["Ana"]


def test_busca_por_senha_nao_mistura_com_cpf(cliente, criar_paciente):
    # O CPF do Bruno tem "001" no meio: numa busca comum por "001", ele
    # apareceria. Mas "N001" tem cara de senha e procura SÓ a senha.
    criar_paciente("Ana", senha="N001")
    criar_paciente("Bruno", cpf="00100200300", senha=None)
    assert len(cliente.get("/api/pacientes?q=001").get_json()["fila"]) == 1  # (o Bruno)

    fila = cliente.get("/api/pacientes?q=N001").get_json()["fila"]

    assert [p["nome"] for p in fila] == ["Ana"]
