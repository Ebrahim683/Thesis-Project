import httpStatus from 'http-status';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { DemoService } from './demo.service';
import { Request, Response } from 'express';
import { User } from '@prisma/client';

const verify = catchAsync(async (req: Request, res: Response) => {
  const result = await DemoService.verify(req.body);
  sendResponse<Partial<User>>(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Verification successful',
    data: result,
  });
});

export const DemoController = {
  verify,
};
