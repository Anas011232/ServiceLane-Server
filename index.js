const express = require('express')
const cors = require('cors')
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const app = express()
var admin = require("firebase-admin");

const decodedd = Buffer.from(process.env.FIREBASE_SERVICE_KEY, 'base64').toString('utf8')

var serviceAccount = JSON.parse(decodedd)

require('dotenv').config()
const port = process.env.PORT || 3000

app.use(cors());
app.use(express.json());

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});

const verifyToken = async (req, res, next) => {
    const authHeader = req.headers?.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).send({ message: 'unauthorized access' })

    }
    const token = authHeader.split(' ')[1];

    try {
        const decoded = await admin.auth().verifyIdToken(token)
        req.decoded = decoded;
        next();
    }
    catch (error) {
        return res.status(401).send({ message: 'unauthorized access' })

    }
}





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




        const myDB = client.db("myDB")
        const myTable = myDB.collection("ServiceInfo")

        const myBookDB = client.db("myBookServiceDB")
        const myBookTable = myBookDB.collection("BookServiceInfo")

        const serviceTable = myDB.collection("ServiceInfo");

        app.post('/users', async (req, res) => {
            const newUser = req.body;
            const result = await myTable.insertOne(newUser);
            res.send(result)


        })


        app.get('/users', (req, res, next) => {
            if (!req.query.email) {
                // public route
                return myTable.find().toArray().then(result => res.send(result));
            } else {
                // protected route
                verifyToken(req, res, () => {
                    if (req.decoded.email !== req.query.email) {
                        return res.status(403).send({ message: 'forbidden access' });
                    }
                    myTable.find({ email: req.query.email }).toArray().then(result => res.send(result));
                });
            }
        });



        app.delete('/users/:id', async (req, res) => {
            const id = req.params.id;

            try {

                const user = await myTable.findOne({ _id: new ObjectId(id) });

                if (!user) {
                    return res.status(404).send({ message: "User not found" });
                }

                const userEmail = user.email;


                const userDeleteResult = await myTable.deleteOne({ _id: new ObjectId(id) });


                const bookingDeleteResult = await myBookTable.deleteMany({ userEmail });


                res.send({
                    userDeleted: userDeleteResult,
                    bookingsDeleted: bookingDeleteResult,

                });

            } catch (err) {
                console.error("❌ Delete failed:", err);
                res.status(500).send({ error: "Internal Server Error" });
            }
        });



        app.get('/updateUser/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) }
            const result = await myTable.findOne(query)
            res.send(result)
        })

        app.put('/updateUser/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) }
            const user = req.body;
            const updatedDoc = {
                $set: user
            }
            const options = { upsert: true }
            const result = await myTable.updateOne(query, updatedDoc, options)
            res.send(result)

        })

        app.get('/service/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) }
            const result = await myTable.findOne(query)
            res.send(result)
        })

        //Booking er kaj shuruuuuu

        app.post('/bookings', async (req, res) => {
            const newUser = req.body;
            const result = await myBookTable.insertOne(newUser);
            res.send(result)


        })


        app.get('/bookings', async (req, res) => {
            const userEmail = req.query.userEmail;


            if (!userEmail) {
                try {
                    const cursor = myBookTable.find();
                    const result = await cursor.toArray();
                    return res.send(result);
                } catch (err) {
                    return res.status(500).send({ message: 'Server error' });
                }
            }


            const authHeader = req.headers?.authorization;
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                return res.status(401).send({ message: 'unauthorized access' });
            }
            const token = authHeader.split(' ')[1];

            try {
                const decoded = await admin.auth().verifyIdToken(token);

                if (decoded.email !== userEmail) {
                    return res.status(403).send({ message: 'forbidden access' });
                }

                const result = await myBookTable.find({ userEmail }).toArray();
                return res.send(result);

            } catch (error) {
                return res.status(401).send({ message: 'invalid token' });
            }
        });


        app.get('/bookings/:email', verifyToken, async (req, res) => {
            const userEmail = req.params.email;

            if (userEmail !== req.decoded.email) {
                return res.status(403).send({ message: 'forbidden access' });
            }

            try {
                const result = await myBookTable.find({ userEmail }).toArray();
                res.send(result);
            } catch (err) {
                res.status(500).send({ message: 'Server error' });
            }
        });


        // PATCH route to update status
        app.patch("/bookings/:id", async (req, res) => {
            const id = req.params.id;
            const { serviceStatus } = req.body;
            const filter = { _id: new ObjectId(id) };
            const updateDoc = {
                $set: {
                    serviceStatus: serviceStatus,
                },
            };
            const result = await myBookTable.updateOne(filter, updateDoc);
            res.send(result);
        });


        // Connect the client to the server	(optional starting in v4.7)
        // await client.connect();
        // Send a ping to confirm a successful connection
        // await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
        // // Ensures that the client will close when you finish/error
        // await client.close();
    }



}
run().catch(console.dir);

app.get('/', (req, res) => {
    res.send('Service Lane Website')
})

app.listen(port, () => {
    console.log(`AEleven app listening on port ${port}`)
})