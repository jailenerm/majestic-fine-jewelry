CIS485 PROJECT - MAJESTIC FINE JEWELRY
Student: Jailene Rodriguez
Node.js / Express / EJS / MongoDB portal with web-cart

HOW TO RUN
1. Make sure MongoDB is running on this computer (mongodb://127.0.0.1:27017).
2. Open a terminal in this folder and run:   node main.js
3. Open http://localhost:3000 in a browser.
4. Click Register, create an account, then log in.

The node_modules folder is included, so no "npm install" is needed.

DATABASE: jewelrystore
  login    - registered users (passwords are stored hashed with bcryptjs)
  catalog  - loaded from catalog.json every time the server starts
  cart     - each user's cart items

NOTES
- Sessions last 6 minutes (cookie expires: 360000). After that you are sent back to the login page.
- Every page except /login and /register requires a login.

FILES
  main.js                  server, schemas, routes, session validation
  classes/ShoppingCart.js  ShoppingCart class (all cart collection access)
  classes/Login.js         Login class (all login collection access)
  catalog.json             5 jewelry items used to initialize the catalog collection
  views/                   layout.ejs + login, register, products, solopage, about,
                           contact, cart, thankyou
  public/                  Confetti template CSS, store.css, product images
