import os
from app import create_app

app = create_app()

if __name__ == "__main__":
    app.run(
        host=os.getenv("HOST", "0.0.0.0"),
        port=int(os.getenv("PORT", "4173")),
        debug=os.getenv("FLASK_DEBUG", "1") == "1",
        use_reloader=False,
    )
