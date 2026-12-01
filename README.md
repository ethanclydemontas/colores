# colores

a small color-palette gallery, arranged like an art wall.

## run with xampp

1. Copy the project folder to `C:\xampp\htdocs\colores` (or `/opt/lampp/htdocs/colores` on linux).
2. Start apache and mysql from the xampp control panel.
3. Open `http://localhost/phpmyadmin`, choose **import**, and import `sql/schema.sql`. The script creates the `colores` database and adds sample palettes.
4. If your mysql account is not the xampp default (`root` with an empty password), set `DB_HOST`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` for apache's php process. The defaults are `127.0.0.1`, `colores`, `root`, and an empty password.
5. Visit `http://localhost/colores`.

The site uses php 8 with pdo_mysql and vanilla javascript. Likes and the personal collection are stored in the browser; the database stores the shared like counter. No build or package-install step is needed.