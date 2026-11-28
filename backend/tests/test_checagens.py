"""Testes das checagens que o servidor.py faz ao ligar."""

import json
import os
import subprocess
import sys
from pathlib import Path

from flask_migrate import stamp

from app import avisos_de_usuarios, db, migrate, migracoes_pendentes

PASTA_BACKEND = Path(__file__).resolve().parent.parent


# ---------- Usuários ----------

def test_sem_nenhum_usuario_avisa(app):
    avisos = avisos_de_usuarios()

    assert len(avisos) == 1
    assert avisos[0].startswith("Nenhum usuário cadastrado")
    assert "criar-usuario" in avisos[0] and "--admin" in avisos[0]  # diz o que fazer


def test_so_recepcao_avisa(app, usuario):
    assert avisos_de_usuarios()[0].startswith("Nenhum administrador ativo")


def test_admin_desativado_nao_conta(app, admin):
    admin.ativo = False
    db.session.commit()

    assert avisos_de_usuarios()[0].startswith("Nenhum administrador ativo")


def test_com_admin_ativo_tudo_certo(app, admin, usuario):
    assert avisos_de_usuarios() == []


# ---------- Migrations ----------

def test_banco_sem_versao_esta_desatualizado(app):
    """Os testes criam as tabelas direto (create_all), sem a tabela de
    versão do Alembic: para ele, é um banco que nunca foi atualizado."""
    assert migracoes_pendentes()


def test_banco_na_ultima_versao_esta_em_dia(app):
    stamp(directory=migrate.directory)  # marca como "na última versão"

    assert not migracoes_pendentes()
    db.session.execute(db.text("DROP TABLE alembic_version"))  # não vazar para outros testes


def test_atualizacao_automatica_num_banco_novo(tmp_path):
    """De verdade, num processo separado (com o próprio banco em arquivo):
    banco vazio -> desatualizado -> aplicar -> em dia, com todas as tabelas.
    É o que acontece na primeira vez que o servidor.py liga."""
    codigo = """
import json
from app import app, aplicar_migracoes, db, migracoes_pendentes
with app.app_context():
    antes = migracoes_pendentes()
    aplicar_migracoes()
    depois = migracoes_pendentes()
    tabelas = sorted(db.inspect(db.engine).get_table_names())
    locais = db.session.execute(db.text("SELECT COUNT(*) FROM local")).scalar()
print(json.dumps({"antes": antes, "depois": depois, "tabelas": tabelas, "locais": locais}))
"""
    ambiente = {**os.environ, "DATABASE_URL": f"sqlite:///{tmp_path / 'novo.db'}",
                "SECRET_KEY": "teste"}
    resultado = subprocess.run(
        [sys.executable, "-c", codigo], cwd=PASTA_BACKEND, env=ambiente,
        capture_output=True, text=True, timeout=120,
    )

    assert resultado.returncode == 0, resultado.stderr
    dados = json.loads(resultado.stdout.strip().splitlines()[-1])
    assert dados["antes"] is True
    assert dados["depois"] is False
    assert {"paciente", "usuario", "local", "tentativa_login", "alembic_version"} <= set(dados["tabelas"])
    assert dados["locais"] == 4  # a migration já cadastra os 4 locais iniciais

