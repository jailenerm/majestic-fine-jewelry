// ===================================================================
// ShoppingCart class - the ONLY code that reads or writes the cart
// collection. getCart(userid) loads a user's cart into this.items;
// getTotal(), emptyCart() and printCart() then work on that cart.
// ===================================================================
class ShoppingCart
{
	// CartModel    = mongoose model for the cart collection
	// CatalogModel = mongoose model for the catalog collection
	constructor(CartModel, CatalogModel)
	{
		this.CartModel = CartModel;
		this.CatalogModel = CatalogModel;
		this.userid = null;
		this.items = [];
	}

	// Adds an item to the user's cart.
	// If the item is already in the cart, its quantity goes up by newqty (1 by default).
	async addItem(userid, itemID, newqty = 1)
	{
		newqty = parseInt(newqty) || 1;
		const existing = await this.findItem(userid, itemID);

		if (existing == null)
		{
			// Name, price and image come from the catalog, not from the browser
			const product = await this.CatalogModel.findOne({ code: itemID }).exec();
			if (product == null) return null;

			const item = new this.CartModel(
			{
				userid: userid,
				code: product.code,
				name: product.name,
				price: product.price,
				quantity: newqty,
				image: product.image
			});
			return await item.save();
		}
		else
		{
			const qty = parseInt(existing.quantity) + newqty;
			await this.CartModel.updateOne({ userid: userid, code: itemID }, { quantity: qty }).exec();
			existing.quantity = qty;
			return existing;
		}
	}

	// Returns one cart item (or null)
	async findItem(userid, itemID)
	{
		return await this.CartModel.findOne({ userid: userid, code: itemID }).exec();
	}

	// Deletes one item from the user's cart
	async delItem(userid, itemID)
	{
		await this.CartModel.deleteOne({ userid: userid, code: itemID }).exec();
	}

	// Changes an item's quantity. A quantity of 0 or less deletes the item.
	async setItemQty(userid, itemID, newQty)
	{
		const qty = parseInt(newQty);
		if (isNaN(qty)) return;
		if (qty <= 0) return await this.delItem(userid, itemID);
		await this.CartModel.updateOne({ userid: userid, code: itemID }, { quantity: qty }).exec();
	}

	// Loads (and returns) every item in the user's cart
	async getCart(userid)
	{
		this.userid = userid;
		this.items = await this.CartModel.find({ userid: userid }).exec();
		return this.items;
	}

	// Grand total of the cart loaded by getCart()
	getTotal()
	{
		let total = 0;
		for (const item of this.items)
			total += parseFloat(item.price) * parseInt(item.quantity);
		return total;
	}

	// Deletes every item in the cart loaded by getCart()
	async emptyCart()
	{
		if (this.userid == null) return;
		await this.CartModel.deleteMany({ userid: this.userid }).exec();
		this.items = [];
	}

	// Prints the cart to the server console (handy for debugging) and returns it as text
	printCart()
	{
		let text = `CART FOR ${this.userid}\n`;
		for (const item of this.items)
		{
			const subtotal = parseFloat(item.price) * parseInt(item.quantity);
			text += `${item.code}  ${item.name}  qty:${item.quantity}  $${item.price.toFixed(2)}  subtotal:$${subtotal.toFixed(2)}\n`;
		}
		text += `GRAND TOTAL: $${this.getTotal().toFixed(2)}`;
		console.log(text);
		return text;
	}
}

module.exports = ShoppingCart;
