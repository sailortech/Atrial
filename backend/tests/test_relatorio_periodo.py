"""Testes do relatório por período (vários dias juntos)."""

from datetime import date, datetime, timedelta

import pytest

from app import comparar_periodos, periodo_anterior, relatorio_do_dia, relatorio_do_periodo

SEG = date(2026, 11, 16)
TER = date(2026, 11, 17)
QUA = date(2026, 11, 18)


def as_(dia, hora, minuto=0):
    """as_(TER, 9, 30) -> 17/11/2026 às 09:30"""
    return datetime(dia.year, dia.month, dia.day, hora, minuto)


@pytest.fixture
def tres_dias(criar_paciente):
    # Segunda: 1 paciente, esperou 10 min, atendimento de 20 min
    criar_paciente("Ana", status="Concluído", local="Triagem", chegada=as_(SEG, 8),
                   chamado_em=as_(SEG, 8, 10), concluido_em=as_(SEG, 8, 30))
    # Terça: nada
    # Quarta: 3 pacientes, cada um esperou 40 min
    for nome in ("Bruno", "Carla", "Davi"):
        criar_paciente(nome, status="Concluído", local="Triagem", chegada=as_(QUA, 9),
                       chamado_em=as_(QUA, 9, 40), concluido_em=as_(QUA, 10))
    # Quarta: um que não veio quando chamado
    criar_paciente("Edu", status="Não compareceu", chegada=as_(QUA, 11),
                   chamado_em=as_(QUA, 11, 40), concluido_em=as_(QUA, 12))


def test_soma_os_dias(tres_dias):
    dados = relatorio_do_periodo(SEG, QUA)

    assert dados["chegaram"] == 5
    assert dados["atendidos"] == 4
    assert dados["nao_compareceram"] == 1


def test_media_usa_todos_os_pacientes_e_nao_a_media_dos_dias(tres_dias):
    dados = relatorio_do_periodo(SEG, QUA)

    # Esperas: 10 (Ana) + 40 x 4 (Bruno, Carla, Davi, Edu) = 170 / 5 = 34.
    # "Média das médias" daria (10 + 40) / 2 = 25: errado.
    assert dados["espera_media"] == pytest.approx(34)
    assert dados["maior_espera"] == 40


def test_uma_linha_por_dia_inclusive_os_vazios(tres_dias):
    por_dia = relatorio_do_periodo(SEG, QUA)["por_dia"]

    assert [linha["dia"] for linha in por_dia] == [SEG, TER, QUA]
    assert [linha["chegaram"] for linha in por_dia] == [1, 0, 4]
    assert [linha["atendidos"] for linha in por_dia] == [1, 0, 3]
    assert por_dia[1]["espera_media"] is None   # terça: ninguém
    assert por_dia[2]["nao_compareceram"] == 1


def test_por_local_soma_o_periodo(tres_dias):
    linhas = {l["local"]: l for l in relatorio_do_periodo(SEG, QUA)["por_local"]}

    assert linhas["Triagem"]["atendidos"] == 4
    assert linhas["Triagem"]["duracao_media"] == pytest.approx((20 + 20 * 3) / 4)


def test_um_dia_so_bate_com_o_relatorio_do_dia(tres_dias):
    """As duas telas usam as mesmas contas: nunca podem discordar."""
    periodo = relatorio_do_periodo(QUA, QUA)
    dia = relatorio_do_dia(QUA)

    for chave in ("chegaram", "atendidos", "nao_compareceram", "espera_media",
                  "maior_espera", "duracao_media", "por_prioridade", "por_local"):
        assert periodo[chave] == dia[chave], chave


def test_dias_fora_do_periodo_nao_entram(tres_dias):
    dados = relatorio_do_periodo(TER, TER)

    assert dados["chegaram"] == 0
    assert dados["espera_media"] is None


def test_o_ultimo_dia_entra_inteiro(criar_paciente):
    criar_paciente("Tarde da noite", chegada=as_(QUA, 23, 59))

    assert relatorio_do_periodo(SEG, QUA)["chegaram"] == 1


# ---------- Comparação com o período anterior ----------

def test_periodo_anterior_tem_o_mesmo_tamanho_e_encosta_no_inicio():
    assert periodo_anterior(date(2026, 11, 23), date(2026, 11, 29)) == (
        date(2026, 11, 16), date(2026, 11, 22))
    assert periodo_anterior(QUA, QUA) == (TER, TER)                   # um dia: a véspera
    assert periodo_anterior(date(2026, 3, 1), date(2026, 3, 31)) == (  # 31 dias para trás
        date(2026, 1, 29), date(2026, 2, 28))


def test_comparacao_usa_os_minutos_que_a_tela_mostra():
    atual = {"chegaram": 10, "atendidos": 8, "espera_media": 24.9, "duracao_media": 20.0}
    anterior = {"chegaram": 4, "atendidos": 9, "espera_media": 21.1, "duracao_media": None}

    assert comparar_periodos(atual, anterior) == {
        "chegaram": 6,
        "atendidos": -1,
        "espera_media": 3,        # a tela mostra 24 e 21 -> 3 (e não 3,8)
        "duracao_media": None,    # antes ninguém foi atendido: não há o que comparar
    }


def test_api_compara_com_os_dias_anteriores(cliente, tres_dias):
    # Período anterior a 17-18/11 = 15-16/11; segunda (16) tem a Ana
    # (espera 10). 17-18/11: 4 chegadas, espera 40.
    dados = cliente.get("/api/relatorio/periodo?inicio=2026-11-17&fim=2026-11-18").get_json()

    assert dados["comparacao"] == {
        "inicio": "2026-11-15", "fim": "2026-11-16",
        "chegaram": 3, "atendidos": 2, "espera_media": 30, "duracao_media": 0,
    }


# ---------- API (React) ----------

def test_api_do_periodo(cliente, tres_dias):
    dados = cliente.get("/api/relatorio/periodo?inicio=2026-11-16&fim=2026-11-18").get_json()

    assert dados["inicio"] == "2026-11-16"
    assert dados["fim"] == "2026-11-18"
    assert dados["dias"] == 3
    assert dados["chegaram"] == 5
    assert dados["espera_media"] == "34 min"   # já formatado
    assert dados["por_dia"][0] == {
        "dia": "2026-11-16", "chegaram": 1, "atendidos": 1,
        "nao_compareceram": 0, "espera_media": "10 min",
    }
    assert dados["por_dia"][1]["espera_media"] == "-"


def test_api_do_periodo_sem_datas_sao_os_ultimos_7_dias(cliente):
    dados = cliente.get("/api/relatorio/periodo").get_json()

    hoje = date.today()
    assert dados["fim"] == dados["hoje"] == hoje.isoformat()
    assert dados["inicio"] == (hoje - timedelta(days=6)).isoformat()
    assert dados["dias"] == len(dados["por_dia"]) == 7


def test_api_do_periodo_datas_trocadas(cliente):
    dados = cliente.get("/api/relatorio/periodo?inicio=2026-11-18&fim=2026-11-16").get_json()

    assert (dados["inicio"], dados["fim"]) == ("2026-11-16", "2026-11-18")


def test_api_do_periodo_data_invalida_usa_o_padrao(cliente):
    dados = cliente.get("/api/relatorio/periodo?inicio=banana&fim=2026-11-18").get_json()

    assert (dados["inicio"], dados["fim"]) == ("2026-11-12", "2026-11-18")


def test_api_do_periodo_tem_limite_de_um_ano(cliente):
    dados = cliente.get("/api/relatorio/periodo?inicio=1990-01-01&fim=2026-11-18").get_json()

    assert dados["dias"] == 366
    assert dados["inicio"] == "2025-11-18"


def test_api_do_periodo_exige_login(cliente_anonimo):
    assert cliente_anonimo.get("/api/relatorio/periodo").status_code == 401
