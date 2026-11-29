"""Aviso de quem está esperando demais na fila (limite por prioridade)."""

from datetime import datetime, timedelta

import pytest

import app as modulo_app
from app import LIMITES_DE_ESPERA, espera_longa

AGORA = datetime(2026, 11, 18, 10, 0)


@pytest.fixture(autouse=True)
def relogio_parado(monkeypatch):
    """Todos os testes daqui rodam às 10h de 18/11 (relógio fixo)."""
    monkeypatch.setattr(modulo_app, "agora", lambda: AGORA)


def ha(minutos):
    return AGORA - timedelta(minutes=minutos)


@pytest.mark.parametrize("prioridade, limite", LIMITES_DE_ESPERA.items())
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
