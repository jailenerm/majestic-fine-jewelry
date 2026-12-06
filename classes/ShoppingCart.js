class ShoppingCart
{
	constructor(CartModel, CatalogModel)
	{
		this.CartModel = CartModel;
		this.CatalogModel = CatalogModel;
		this.userid = null;
		this.items = [];
	}

	async addItem(userid, itemID, newqty = 1)
	{
		newqty = parseInt(newqty) || 1;
		const existing = await this.findItem(userid, itemID);

		if (existing == null)
		{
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

	async findItem(userid, itemID)
	{
		return await this.CartModel.findOne({ userid: userid, code: itemID }).exec();
	}

	async delItem(userid, itemID)
	{
		await this.CartModel.deleteOne({ userid: userid, code: itemID }).exec();
	}

	async setItemQty(userid, itemID, newQty)
	{
		const qty = parseInt(newQty);
		if (isNaN(qty)) return;
		if (qty <= 0) return await this.delItem(userid, itemID);
		await this.CartModel.updateOne({ userid: userid, code: itemID }, { quantity: qty }).exec();
	}

	async getCart(userid)
	{
		this.userid = userid;
		this.items = await this.CartModel.find({ userid: userid }).exec();
		return this.items;
	}

	getTotal()
	{
		let total = 0;
		for (const item of this.items)
			total += parseFloat(item.price) * parseInt(item.quantity);
		return total;
	}

	async emptyCart()
	{
		if (this.userid == null) return;
		await this.CartModel.deleteMany({ userid: this.userid }).exec();
		this.items = [];
	}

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
