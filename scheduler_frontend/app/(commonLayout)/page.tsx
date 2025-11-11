"use client";
import BookingList from "@/components/modules/Dasboard/BookingList/BookingList";
import DashboardHeader from "@/components/modules/Dasboard/DashboardHeader/DashboardHeader";
import MakeBookingRequest from "@/components/modules/MakeBookingRequest/MakeBookingRequest";
import { BookingResponse } from "@/interfaces/BookingProps";
import { useState } from "react";

interface ApiResponse {
  success: boolean;
  message: string;
  data: BookingResponse;
}

export default function Dashboard() {
  const [data, setData] = useState<ApiResponse>();
  const [limit, setLimit] = useState<number>(12);
  const [page, setPage] = useState<number>(1);

  return (
    <div className="flex w-full">
      {/* Main Content */}
      <div className="flex-1 p-4 mx-4">
        <DashboardHeader
          setData={setData}
          page={page}
          limit={limit}
          setPage={setPage}
          setLimit={setLimit}
        />

        <hr className="mt-2"></hr>
        <div className="mt-6">
          <MakeBookingRequest />
        </div>
        <div className="mt-2">
          {/* <p className="text-muted-foreground">
            Dashboard content goes here...
          </p> */}
          <BookingList
            limit={limit}
            page={page}
            bookings={data?.data?.data}
            setPage={setPage}
            setLimit={setLimit}
          />
        </div>
      </div>
    </div>
  );
}
