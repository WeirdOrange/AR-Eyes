import express from 'express';
import uploadRouter from './routes/upload';

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware for JSON parsing
app.use(express.json())

app.use('/api/nodeodm-proxy', uploadRouter);

app.listen(PORT, () => {
    console.log(`Image Processor service running on PORT ${PORT}`)
})