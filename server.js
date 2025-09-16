const express = require('express');
const axios = require('axios');
const cors = require('cors');
const redis = require('redis');

const DEFAULT_EXPIRATION = 3600;

const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(cors());

const redisClient = redis.createClient();
redisClient.connect();

app.get('/photos', async (req, res) => {
    const albumId = req.query.albumId;
    const redisKey = `photos?albumId=${albumId}`;

    const data = await getOrSetCache(redisKey, async () => {
        const { data } = await axios.get('https://jsonplaceholder.typicode.com/photos', {
            params: { albumId }
        });
        return data;
    });

    res.json(data);
});

app.get('/photos/:id', async (req, res) => {
    const photoId = req.params.id;
    const redisKey = `photos:${photoId}`;

    const data = await getOrSetCache(redisKey, async () => {
        const { data } = await axios.get(`https://jsonplaceholder.typicode.com/photos/${photoId}`);
        return data;
    });

    res.json(data);
});

function getOrSetCache(key, cb) {

    return new Promise(async (resolve, reject) => {
        const data = await redisClient.get(key);    

        if (data !== null) {
            return resolve(JSON.parse(data));
        }

        const freshData = await cb();
        redisClient.set(key, JSON.stringify(freshData), { EX: DEFAULT_EXPIRATION });
        resolve(freshData);
    });

}

app.listen(3000, () => {
    console.log('Server is running on port 3000');
});