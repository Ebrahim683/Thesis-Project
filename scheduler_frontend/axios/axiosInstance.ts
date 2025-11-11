import axios from "axios";

const instance = axios.create({
  withCredentials: true, // Enable sending cookies with requests
});
instance.defaults.headers.post["Content-Type"] = "application/json";
instance.defaults.headers["accept"] = "application/json";
instance.defaults.timeout = 60000;

// Track if we're currently refreshing to avoid multiple refresh calls
let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });

  failedQueue = [];
};

//? Add a response interceptor for handling token refresh
instance.interceptors.response.use(
  (response) => {
    // If response is successful, just return it
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // If error is 401 and we haven't tried to refresh yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // If already refreshing, queue this request
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => {
            return instance(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Call refresh token endpoint
        console.log("Access token expired, refreshing...");
        await instance.post(
          `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/auth/refresh-token`
        );

        console.log("Token refreshed successfully");
        processQueue(null, "success");
        isRefreshing = false;

        // Retry the original request
        return instance(originalRequest);
      } catch (refreshError) {
        console.error("Token refresh failed:", refreshError);
        processQueue(refreshError, null);
        isRefreshing = false;

        // Refresh failed, redirect to login
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

//? Add a response interceptor
// instance.interceptors.response.use(
//   function (response ) {
//     // Any status code that lie within the range of 2xx cause this function to trigger
//     // Do something with response data
//     const responseObject = {
//       data: response?.data,
//       meta: response?.meta,
//     };
//     return responseObject;
//   }
//   // async function (error) {
//   //   // Any status codes that falls outside the range of 2xx cause this function to trigger
//   //   // Do something with response error
//   //   const config = error.config;
//   //   if (error?.response?.status === 500 && !config.sent) {
//   //     config.sent = true;

//   //     const res = await getNewAccessToken();
//   //     const accessToken = res?.data?.accessToken;
//   //     const user = decodeToken(accessToken);

//   //     // Dispatch action to update the token and user in Redux store
//   //     store.dispatch(setUser({ user: user, token: accessToken }));

//   //     config.headers["Authorization"] = accessToken;
//   //     return instance(config);
//   //   } else {
//   //     const responseObject = {
//   //       statusCode: error?.response?.data?.statusCode || 500,
//   //       message: error?.response?.data?.message || "Something went wrong!!!",
//   //       errorMessages: error?.response?.data?.message,
//   //     };
//   //     return Promise.reject(responseObject); // Reject the promise with the error object
//   //   }
//   // }
// );

export { instance };
