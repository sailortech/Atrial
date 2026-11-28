"""Testes do backup do banco (flask --app app backup, e ao ligar o servidor)."""

import sqlite3
from datetime import datetime, timedelta

import pytest

import app as modulo_app
from app import fazer_backup


def pacientes_no_backup(caminho):
    """Abre a cópia como um banco comum e lista os nomes."""
    with sqlite3.connect(caminho) as conexao:
        nomes = [linha[0] for linha in conexao.execute("SELECT nome FROM paciente ORDER BY nome")]
    conexao.close()
    return nomes


@pytest.fixture
def relogio(monkeypatch):
    """Cada backup "acontece" um minuto depois do anterior."""
    momentos = iter(datetime(2026, 11, 28, 8, 0) + timedelta(minutes=m) for m in range(100))
    monkeypatch.setattr(modulo_app, "agora", lambda: next(momentos))


def test_backup_e_uma_copia_completa_do_banco(app, criar_paciente, tmp_path, relogio):
    criar_paciente("Ana")
    criar_paciente("Bruno")

    destino = fazer_backup(tmp_path)

    assert destino.name == "atrial-2026-11-28_080000.db"
    assert pacientes_no_backup(destino) == ["Ana", "Bruno"]


def test_backup_nao_muda_depois(app, criar_paciente, tmp_path, relogio):
    """É uma FOTO do momento: o que acontece depois não entra nela."""
    criar_paciente("Ana")
    destino = fazer_backup(tmp_path)

    criar_paciente("Bruno")

    assert pacientes_no_backup(destino) == ["Ana"]


def test_guarda_so_os_mais_recentes(app, tmp_path, relogio):
    for _ in range(5):
        fazer_backup(tmp_path, manter=3)

    nomes = sorted(arquivo.name for arquivo in tmp_path.iterdir())
    assert nomes == [
        "atrial-2026-11-28_080200.db",
        "atrial-2026-11-28_080300.db",
        "atrial-2026-11-28_080400.db",
    ]


def test_nao_apaga_outros_arquivos_da_pasta(app, tmp_path, relogio):
    """Só mexe nos arquivos que ele mesmo criou."""
    (tmp_path / "importante.txt").write_text("não apague", encoding="utf-8")

    for _ in range(3):
        fazer_backup(tmp_path, manter=1)

    assert (tmp_path / "importante.txt").exists()


def test_comando_de_backup(app, criar_paciente, tmp_path, monkeypatch, relogio):
    monkeypatch.setattr(modulo_app, "pasta_de_backups", lambda: tmp_path)
    criar_paciente("Ana")

    resultado = app.test_cli_runner().invoke(args=["backup"])

    assert resultado.exit_code == 0
    assert "Backup salvo em" in resultado.output
    assert pacientes_no_backup(tmp_path / "atrial-2026-11-28_080000.db") == ["Ana"]


def test_pasta_pode_ser_trocada(monkeypatch, tmp_path):
    monkeypatch.setenv("ATRIAL_BACKUPS", str(tmp_path / "outra"))

    assert modulo_app.pasta_de_backups() == tmp_path / "outra"


def test_pasta_padrao_fica_dentro_de_instance(monkeypatch):
    monkeypatch.delenv("ATRIAL_BACKUPS", raising=False)

    pasta = modulo_app.pasta_de_backups()

    assert pasta.name == "backups" and pasta.parent.name == "instance"
