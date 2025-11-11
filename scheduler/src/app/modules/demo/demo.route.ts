import express from 'express';
import { DemoController } from './demo.controller';

const router = express.Router();

router.post('/verify', DemoController.verify);

export const DemoRouter = router;
