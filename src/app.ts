import cors from "cors";
import express from "express";

// Import all routers
import { addressRouter } from "./routes/address.routes";
import { authRouter } from "./routes/auth.routes";
import { cartRouter } from "./routes/cart.routes";
import { categoryRouter } from "./routes/category.routes";
import { checkoutRouter } from "./routes/checkout.routes";
import { healthRouter } from "./routes/health.routes";
import { orderRouter } from "./routes/order.routes";
import { paymentRouter } from "./routes/payment.routes";
import { productRouter } from "./routes/product.routes";
import { supermarketRouter } from "./routes/supermarket.routes";
import { trackingRouter } from "./routes/tracking.routes";

export const app = express();

// Configure CORS for all origins (*)
app.use(cors({ origin: "*" }));
app.use(express.json());

// Mount routers
const apiRouter = express.Router();

apiRouter.use("/addresses", addressRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/cart", cartRouter);
apiRouter.use("/categories", categoryRouter);
apiRouter.use("/checkout", checkoutRouter);
apiRouter.use("/health", healthRouter);
apiRouter.use("/orders", orderRouter);
apiRouter.use("/payments", paymentRouter);
apiRouter.use("/products", productRouter);
apiRouter.use("/supermarkets", supermarketRouter);
apiRouter.use("/tracking", trackingRouter);

app.use("/api/v1", apiRouter);
