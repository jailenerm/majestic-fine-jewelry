// =====================================================================
// Login class - the ONLY code that reads or writes the login collection
// =====================================================================
const bcrypt = require("bcryptjs");

class Login
{
	// LoginModel = the mongoose model for the login collection
	constructor(LoginModel)
	{
		this.LoginModel = LoginModel;
	}

	// Adds a new user. Returns false if the userid is already taken (no duplicates).
	// The password is hashed with bcrypt before it is stored.
	async addUser(userid, passwd, first = "", last = "")
	{
		if (await this.findUser(userid)) return false;

		const user = new this.LoginModel(
		{
			first: first,
			last: last,
			userid: userid,
			password: bcrypt.hashSync(passwd, 10)
		});
		await user.save();
		return true;
	}

	// Returns the full user document (or null if not found)
	async getUser(userid)
	{
		return await this.LoginModel.findOne({ userid: userid }).exec();
	}

	// Returns true if the userid exists, false otherwise
	async findUser(userid)
	{
		const user = await this.getUser(userid);
		return user != null;
	}

	// Returns the user document if userid + password are correct, otherwise null
	async validate(userid, passwd)
	{
		const user = await this.getUser(userid);
		if (user == null) return null;
		if (!bcrypt.compareSync(passwd, user.password)) return null;
		return user;
	}
}

module.exports = Login;
