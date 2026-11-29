"""Testes das planilhas (CSV): do dia, em /api/relatorio/planilha,
e do período, em /api/relatorio/periodo/planilha."""

import csv
import io
from datetime import date, datetime

from app import COLUNAS_DA_PLANILHA, celula_segura, planilha_do_dia, planilha_do_periodo

DIA = date(2026, 11, 18)


def as_(hora, minuto=0, dia=DIA):
    return datetime(dia.year, dia.month, dia.day, hora, minuto)


def ler(texto):
    """CSV (texto) -> lista de linhas, cada uma um dicionário coluna->valor."""
    assert texto.startswith("﻿")  # o BOM que o Excel precisa
    return list(csv.DictReader(io.StringIO(texto[1:]), delimiter=";"))


def test_uma_linha_por_paciente_em_ordem_de_chegada(criar_paciente):
    criar_paciente("Bruno", chegada=as_(9))
    criar_paciente("Ana", status="Concluído", local="Consultório 1",
                   chegada=as_(8), chamado_em=as_(8, 20), concluido_em=as_(8, 50))

    linhas = ler(planilha_do_dia(DIA))

    assert [l["Nome"] for l in linhas] == ["Ana", "Bruno"]
    ana = linhas[0]
    assert ana["Chegada"] == "08:00"
    assert ana["Chamado às"] == "08:20"
    assert ana["Saiu às"] == "08:50"
    assert ana["Local"] == "Consultório 1"
    assert ana["Espera (min)"] == "20"
    assert ana["Atendimento (min)"] == "30"
    assert ana["Chamado de novo"] == "Não"
    # Ainda na fila: colunas vazias, e não "-" ou "None"
    assert linhas[1]["Chamado às"] == "" and linhas[1]["Espera (min)"] == ""


def test_nao_compareceu_nao_tem_duracao(criar_paciente):
    criar_paciente("Caio", status="Não compareceu", chegada=as_(8),
                   chamado_em=as_(8, 10), concluido_em=as_(8, 25),
                   ultima_chamada=as_(8, 20))

    caio = ler(planilha_do_dia(DIA))[0]

    assert caio["Situação"] == "Não compareceu"
    assert caio["Atendimento (min)"] == ""  # não foi atendido
    assert caio["Chamado de novo"] == "Sim"


def test_outros_dias_ficam_de_fora_e_horario_de_outro_dia_leva_a_data(criar_paciente):
    criar_paciente("De ontem", chegada=as_(10, dia=date(2026, 11, 17)))
    # Chegou ontem à noite e só foi chamado hoje: entra, com a data na chegada
    criar_paciente("Virou a noite", status="Em atendimento",
                   chegada=as_(23, 50, dia=date(2026, 11, 17)), chamado_em=as_(0, 10))

    linhas = ler(planilha_do_dia(DIA))

    assert [l["Nome"] for l in linhas] == ["Virou a noite"]
    assert linhas[0]["Chegada"] == "17/11 23:50"
    assert linhas[0]["Espera (min)"] == "20"


def test_cpf_e_contatos_nao_vao_para_a_planilha(criar_paciente):
    criar_paciente("Ana", chegada=as_(8), cpf="52998224725",
                   telefone="(11) 98765-4321", email="ana@exemplo.com",
                   observacoes="alergia a dipirona", nascimento="1990-05-10")

    texto = planilha_do_dia(DIA)

    for dado in ("CPF", "52998224725", "98765", "ana@exemplo.com", "dipirona", "1990"):
        assert dado not in texto


def test_texto_que_viraria_formula_ganha_apostrofo():
    assert celula_segura("=HYPERLINK(\"http://x\")") == "'=HYPERLINK(\"http://x\")"
    assert celula_segura("+55") == "'+55"
    assert celula_segura("-1") == "'-1"
    assert celula_segura("@SOMA") == "'@SOMA"
    assert celula_segura("Maria") == "Maria"
    assert celula_segura("") == ""


def test_nome_com_ponto_e_virgula_nao_quebra_as_colunas(criar_paciente):
    criar_paciente('Ana; "Aninha"', chegada=as_(8))

    linhas = ler(planilha_do_dia(DIA))

    assert linhas[0]["Nome"] == 'Ana; "Aninha"'
    assert linhas[0]["Prioridade"] == "Normal"  # a coluna seguinte no lugar certo


def test_rota_baixa_o_arquivo_do_dia(cliente, criar_paciente):
    criar_paciente("Ana", chegada=as_(8))

    resposta = cliente.get("/api/relatorio/planilha?dia=2026-11-18")

    assert resposta.status_code == 200
    assert resposta.mimetype == "text/csv"
    assert resposta.headers["Content-Disposition"] == 'attachment; filename="atrial-2026-11-18.csv"'
    assert resposta.headers["Cache-Control"] == "no-store"
    assert ler(resposta.get_data(as_text=True))[0]["Nome"] == "Ana"


def test_rota_exige_login(cliente_anonimo):
    assert cliente_anonimo.get("/api/relatorio/planilha").status_code == 401


# ---------- Planilha do período ----------

def test_periodo_junta_os_dias_com_a_coluna_dia(criar_paciente):
    criar_paciente("Ana", chegada=as_(8, dia=date(2026, 11, 16)))
    criar_paciente("Bruno", chegada=as_(9, dia=date(2026, 11, 18)))
    criar_paciente("Fora", chegada=as_(9, dia=date(2026, 11, 19)))

    linhas = ler(planilha_do_periodo(date(2026, 11, 16), DIA))

    assert list(linhas[0]) == ["Dia"] + COLUNAS_DA_PLANILHA
    assert [(l["Dia"], l["Nome"], l["Chegada"]) for l in linhas] == [
        ("16/11/2026", "Ana", "08:00"),
        ("18/11/2026", "Bruno", "09:00"),
    ]


def test_periodo_horario_em_outro_dia_leva_a_data(criar_paciente):
    criar_paciente("Virou a noite", status="Concluído",
                   chegada=as_(23, 50, dia=date(2026, 11, 17)),
                   chamado_em=as_(0, 10), concluido_em=as_(0, 30))

    linha = ler(planilha_do_periodo(date(2026, 11, 17), DIA))[0]

    assert linha["Dia"] == "17/11/2026"     # o dia da chegada
    assert linha["Chegada"] == "23:50"
    assert linha["Chamado às"] == "18/11 00:10"
    assert linha["Espera (min)"] == "20"


def test_periodo_registro_antigo_sem_chegada(criar_paciente):
    criar_paciente("Antigo", status="Concluído", chegada=None,
                   chamado_em=as_(10), concluido_em=as_(10, 30))

    linha = ler(planilha_do_periodo(DIA, DIA))[0]

    assert linha["Dia"] == "18/11/2026"
    assert linha["Chegada"] == ""


def test_rota_baixa_o_arquivo_do_periodo(cliente, criar_paciente):
    criar_paciente("Ana", chegada=as_(8))

    resposta = cliente.get("/api/relatorio/periodo/planilha?inicio=2026-11-12&fim=2026-11-18")

    assert resposta.status_code == 200
    assert resposta.mimetype == "text/csv"
    assert resposta.headers["Content-Disposition"] == (
        'attachment; filename="atrial-2026-11-12-a-2026-11-18.csv"'
    )
    assert resposta.headers["Cache-Control"] == "no-store"
    assert ler(resposta.get_data(as_text=True))[0]["Nome"] == "Ana"


def test_rota_do_periodo_exige_login(cliente_anonimo):
    assert cliente_anonimo.get("/api/relatorio/periodo/planilha").status_code == 401
