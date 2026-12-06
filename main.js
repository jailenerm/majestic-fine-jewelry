const getJSONString = function(obj) { return JSON.stringify(obj, null, 2); };

var express = require("express");
var app = express();
const layouts = require("express-ejs-layouts");
const mongoose = require("mongoose");
const session = require("express-session");
let cookieParser = require("cookie-parser");
const flash = require("connect-flash");
const fs = require("fs");
const path = require("path");

const Login = require("./classes/Login");
const ShoppingCart = require("./classes/ShoppingCart");

const DB_URL = "mongodb://127.0.0.1:27017/jewelrystore";
mongoose.connect(DB_URL, { useNewUrlParser: true, useUnifiedTopology: true });
const db = mongoose.connection;
db.on("error", (err) => console.log("MONGODB CONNECTION ERROR: " + err));
db.once("open", () =>
{
	console.log("Connected to MongoDB: " + DB_URL);
	loadCatalog();
});

var loginSchema = new mongoose.Schema(
{
	first: String,
	last: String,
	userid: String,
	password: String
});
var catalogSchema = new mongoose.Schema(
{
	code: String,
	name: String,
	description: String,
	price: Number,
	quantity: Number,
	image: String
});
var cartSchema = new mongoose.Schema(
{
	userid: String,
	code: String,
	name: String,
	price: Number,
	quantity: Number,
	image: String
});

// Third argument = exact collection name: login, catalog, cart
var LoginModel = mongoose.model("login", loginSchema, "login");
var Catalog = mongoose.model("catalog", catalogSchema, "catalog");
var Cart = mongoose.model("cart", cartSchema, "cart");

const login = new Login(LoginModel);

function loadCatalog()
{
	const items = JSON.parse(fs.readFileSync(path.join(__dirname, "catalog.json"), "utf8"));
	Catalog.deleteMany({}, function(err)
	{
		if (err) return console.log("CATALOG ERROR: " + err);
		Catalog.insertMany(items, function(err, docs)
		{
			if (err) return console.log("CATALOG ERROR: " + err);
			console.log(`Catalog collection loaded with ${docs.length} items from catalog.json`);
		});
	});
}

app.use(layouts);
app.set("view engine", "ejs");
app.use(express.static("public"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
	session(
	{
		name: "starmap",
		secret: "Th1s1&AS3cr3t",
		resave: false,
		saveUninitialized: true,
		cookie: { secure: false, expires: 360000 }   
	})
);
app.use(cookieParser());
app.use(flash());

app.use((req, res, next) =>
{
	console.log(`request made to: ${req.url}`);
	res.locals.flag = req.session.flag;
	res.locals.userid = req.session.userid;
	res.locals.first = req.session.first;
	next();
});

const openPages = ["/login", "/register"];
app.use((req, res, next) =>
{
	if (openPages.includes(req.path)) return next();
	if (req.session.userid) return next();
	if (req.method == "POST") return res.status(401).send("Please log in"); 
	res.redirect("/login");
});

function esc(text)
{
	return String(text)
		.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function handleError(res, err)
{
	console.log("ERROR: " + err);
	res.status(500).send("Something went wrong: " + esc(err.message || err));
}

app.get("/login", (req, res) =>
{
	if (req.session.userid) return res.redirect("/products");
	res.render("login.ejs", { message: req.flash("message"), error: req.flash("error") });
});

app.post("/login", async (req, res) =>
{
	try
	{
		const userid = (req.body.userid || "").trim();
		const password = req.body.password || "";
		const user = await login.validate(userid, password);
		if (user == null)
		{
			req.flash("error", "Invalid userid or password.");
			return res.redirect("/login");
		}
		req.session.userid = user.userid;
		req.session.first = user.first;
		req.session.flag = "1";
		res.redirect("/products");
	}
	catch (err) { handleError(res, err); }
});

app.get("/register", (req, res) =>
{
	res.render("register.ejs", { error: req.flash("error") });
});

app.post("/register", async (req, res) =>
{
	try
	{
		const first = (req.body.first || "").trim();
		const last = (req.body.last || "").trim();
		const userid = (req.body.userid || "").trim();
		const password = req.body.password || "";
		const confirm = req.body.confirm || "";

		if (!first || !last || !userid || !password)
		{
			req.flash("error", "Please fill in every field.");
			return res.redirect("/register");
		}
		if (password != confirm)
		{
			req.flash("error", "Passwords do not match.");
			return res.redirect("/register");
		}
		const added = await login.addUser(userid, password, first, last);
		if (!added)
		{
			req.flash("error", `The userid "${userid}" is already taken. Please choose another one.`);
			return res.redirect("/register");
		}
		req.flash("message", "Registration successful! Please log in.");
		res.redirect("/login");
	}
	catch (err) { handleError(res, err); }
});

app.get("/logoff", (req, res) =>
{
	console.log("LOGOFF");
	req.session.destroy(function(err)
	{
		res.clearCookie("starmap");
		res.redirect("/login");
	});
});

app.get("/", (req, res) => res.redirect("/products"));
app.get("/products", (req, res) =>
{
	const item2find = new Object();

	Catalog.find(item2find, "", function(err, data)
	{
		if (err) return handleError(res, err);
		let catdata = "";
		if (data == "")
		{
			catdata = "<p>The catalog is empty.</p>";
		}
		else
		{
			for (var i = 0; i < data.length; i++)
			{
				catdata += `
				<div class="product">
					<span class="left"><a href="/solopage?code=${esc(data[i].code)}"><img src="/images/${esc(data[i].image)}" style="width:200px" alt="${esc(data[i].name)}" /></a></span>
					<div class="title">${esc(data[i].name)}</div>
					<p>
						${esc(data[i].description)} <a href="/solopage?code=${esc(data[i].code)}">More...</a><br />
						<span class="price">$${data[i].price.toFixed(2)}</span>
						<span style="float:right;text-align:left;padding:.5em;">
							<a href="#" onclick="addItem('${esc(data[i].code)}','${esc(data[i].name)}');return false;">Add to Cart</a>&nbsp;&nbsp;<a href="/cart">Goto Cart</a>
						</span>
					</p>
				</div>
				<p style="clear:both"></p>`;
			}
		}
		res.render("products.ejs", { catalog: catdata }); 
	});
});

app.get("/solopage", (req, res) =>
{
	Catalog.findOne({ code: req.query.code }, "", function(err, item)
	{
		if (err) return handleError(res, err);
		if (item == null) return res.redirect("/products");
		res.render("solopage.ejs", { item: item });
	});
});

app.get("/about", (req, res) => res.render("about.ejs"));
app.get("/contact", (req, res) => res.render("contact.ejs"));


app.post("/add", async (req, res) =>
{
	try
	{
		const cart = new ShoppingCart(Cart, Catalog);
		const item = await cart.addItem(req.session.userid, req.body.code, req.body.quantity || 1);
		if (item == null) return res.status(404).send("Item not found");
		console.log(`ADDED ${item.code} for ${req.session.userid} (qty now ${item.quantity})`);
		res.send("ok");
	}
	catch (err) { handleError(res, err); }
});

app.get("/cart", async (req, res) =>
{
	try
	{
		const shoppingCart = new ShoppingCart(Cart, Catalog);
		const data = await shoppingCart.getCart(req.session.userid);
		let cart = "";

		if (data.length == 0)
		{
			cart = "<h3>Your cart is empty.</h3><a class='button' href='/products'>Back To Shopping</a>";
		}
		else
		{
			cart = "<table class='cart'><tr><th>ITEM</th><th>NAME</th><th>QTY</th><th>PRICE</th><th>SUBTOTAL</th></tr>";
			for (var i = 0; i < data.length; i++)
			{
				const code = esc(data[i].code);
				const subtotal = parseFloat(data[i].price) * parseInt(data[i].quantity);
				cart += `<tr>
					<td><img style="width:60px" src="/images/${esc(data[i].image)}" alt="" /></td>
					<td>${esc(data[i].name)}</td>
					<td><div class="qty">
						<input id="qty_${code}" style="width:70px" type="number" min="0" value="${data[i].quantity}" onchange="change2('${code}',this.value)" />
						<a href="/delete?code=${code}" title="Remove item"><img src="/images/x.png" style="width:20px" alt="Delete" /></a>
					</div></td>
					<td class="right">$${data[i].price.toFixed(2)}</td>
					<td class="right">$${subtotal.toFixed(2)}</td>
				</tr>`;
			}
			cart += `<tr><td colspan="4" style="background:black;color:white">GRAND TOTAL:</td><td class="right"><b>$${shoppingCart.getTotal().toFixed(2)}</b></td></tr>`;
			cart += "</table>";
			cart += "<p style='margin-top:15px'><a class='button' href='/products'>Continue Shopping</a> &nbsp; <a class='button' href='/thankyou'>Place-Order</a></p>";
		}
		shoppingCart.printCart();
		res.render("cart.ejs", { cart: cart });
	}
	catch (err) { handleError(res, err); }
});

app.post("/change", async (req, res) =>
{
	try
	{
		const cart = new ShoppingCart(Cart, Catalog);
		await cart.setItemQty(req.session.userid, req.body.code, req.body.quantity);
		res.send("ok");
	}
	catch (err) { handleError(res, err); }
});
app.get("/delete", async (req, res) =>
{
	try
	{
		const cart = new ShoppingCart(Cart, Catalog);
		await cart.delItem(req.session.userid, req.query.code);
		res.redirect("/cart");
	}
	catch (err) { handleError(res, err); }
});

app.get("/thankyou", async (req, res) =>
{
	try
	{
		const cart = new ShoppingCart(Cart, Catalog);
		await cart.getCart(req.session.userid);
		await cart.emptyCart();
		res.render("thankyou.ejs");
	}
	catch (err) { handleError(res, err); }
});

app.listen(3000, function()
{
	console.log("server is listening!!! Open http://localhost:3000");
});
