# atiqqaLam — application side of the kernel

[தமிழ்](README.ta.md)

Persistence helpers shared by every module: connect from the environment, wrap a transaction (the only place BEGIN/COMMIT/ROLLBACK are written), write the append-only audit row, take the next gapless document number. It holds no business rule; the rules are in `nUlakam/atiqqaLam` (eTamil_lang, branch `feat/nivaqi-libs`). Run against PostgreSQL 16.16 by `karuvi/pg_cOqaZY.qmz`; driver limits in urY/OPEN-QUESTIONS.md Q29.
