#!/bin/bash
# Updates https://nbv.mctsolution.com with the latest code from GitHub.
# Run in the cPanel Terminal:   bash ~/nbv-echeque/deploy.sh
set -e
SITE="$HOME/nbv.mctsolution.com"
REPO="$HOME/nbv-echeque"

cd "$REPO"
echo "Getting the latest code from GitHub..."
git pull --ff-only

echo "Copying the website files to $SITE ..."
mkdir -p "$SITE"
cp -r "$REPO/web/." "$SITE/"

if [ ! -f "$HOME/nbv-data/echeque.sqlite" ]; then
  echo ""
  echo "First time: creating the test database and logins..."
  php "$SITE/api/setup.php"
else
  php "$SITE/api/setup.php" --ensure-users
fi

echo ""
echo "Done. Open https://nbv.mctsolution.com"
