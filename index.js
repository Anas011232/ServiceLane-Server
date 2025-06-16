const express = require('express')
const cors = require('cors')
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const app = express()
require('dotenv').config()
const port = process.env.PORT || 3000

app.use(cors())
app.use(express.json())


const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.zfzfmws.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;
// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});
async function run() {
    try {
        // Connect the client to the server	(optional starting in v4.7)
        await client.connect();
        // Send a ping to confirm a successful connection
        await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
        // // Ensures that the client will close when you finish/error
        // await client.close();
    }

    const myDB = client.db("myDB")
    const myTable = myDB.collection("ServiceInfo")

    app.post('/users', async (req, res) => {
        const newUser = req.body;
        const result = await myTable.insertOne(newUser);
        res.send(result)


    })

    app.get('/users', async (req, res) => {
        const cursor = myTable.find();
        const result = await cursor.toArray();
        res.send(result)
    })

    app.get('/users', async (req, res) => {
      const email = req.query.email;

      if (!email) {
        return res.status(400).send({ message: "Email query missing" });
      }
  

      const result = await myTable.find({ email }).toArray();
      res.send(result);
    });

    app.delete('/users/:id',async(req,res)=>{
        const id=req.params.id;
        const query={_id:new ObjectId(id)}
        const result=await myTable.deleteOne(query)
        res.send(result)
    })

     app.get('/updateUser/:id', async (req, res) => {
      const id=req.params.id;
      const query={_id:new ObjectId(id)}
      const result=await myTable.findOne(query)
      res.send(result)
    })

    app.put('/updateUser/:id', async (req, res) =>{
      const id=req.params.id;
      const query={_id:new ObjectId(id)}
      const user=req.body;
      const updatedDoc={
        $set:user
      }
      const options={upsert:true}
      const result=await myTable.updateOne(query,updatedDoc,options)
      res.send(result)
      
    })

    
}
run().catch(console.dir);

app.get('/', (req, res) => {
    res.send('Assignment Eleven')
})

app.listen(port, () => {
    console.log(`AEleven app listening on port ${port}`)
})