import express from 'express';
import uploadRouter from './routes/upload';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type']
}));

// Middleware for JSON parsing
app.use(express.json());

app.use('/api/nodeodm-proxy', uploadRouter);

app.listen(PORT, () => {
    console.log(`Image Processor service running on PORT ${PORT}`)
});