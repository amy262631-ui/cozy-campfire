const D=Date,O=Number(process.env.OFF);globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+O)}static now(){return D.now()+O}};
