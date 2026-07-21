# TeenVerse V3

## Start locally

1. Install Node.js and MongoDB.
2. Open this folder in VS Code.
3. Run:
   npm install
4. Make sure MongoDB is running.
5. Run:
   npm start
6. Open:
   http://localhost:3000

The account whose username matches OWNER_USERNAME in `.env` becomes OWNER.
Default owner username: `ahya`.

## Important before putting it online

- Change JWT_SECRET in `.env`.
- Use MongoDB Atlas instead of the local MongoDB URL.
- Add moderation, reporting, blocking, privacy rules, and adult supervision appropriate for a teen community.

## Correct folder
Run npm commands inside the inner `TeenVerseV3` folder where `package.json` is visible.

## Fix included
This package fixes the online-user refresh race that could make the People panel show 0 active after refreshing the page.
