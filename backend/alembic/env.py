from alembic import context
from app.db import Base, engine
from app import models  # noqa: F401  (registers tables)

def include_object(obj, name, type_, reflected, compare_to):
    return not (type_ == "table" and reflected and compare_to is None)

with engine.connect() as conn:
    context.configure(connection=conn, target_metadata=Base.metadata, include_object=include_object)
    with context.begin_transaction():
        context.run_migrations()
