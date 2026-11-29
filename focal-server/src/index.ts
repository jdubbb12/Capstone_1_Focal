/*

    index.ts
    The main entry point into the backend.
    Requires a configured environment file to properly function.

 */

// Libraries required to actually start the server and begin listening for HTTP requests and do processing.
import Express from "express";
//import type { Response, Request } from "express"; Unused at the moment.
import 'dotenv/config';
import cors from "cors";
import authentication from "./routes/auth.js";
import imageDistribution from "./routes/img-dist.js"
import { authToken, type AuthRequest } from "./middleware/auth-mw.js";
import profile from "./routes/profile.js";

const PORT = process.env.PORT;

// If we cant find PORT for whatever reason, we need to stop now and fix this, otherwise we will have uncaught exceptions later.
if (PORT === undefined) {
    throw new Error(`[ERROR}\tPort cannot be read.`)
}

if (process.env.DATABASE_PORT === undefined) { // I've learned from my mistakes.
    throw new Error("[ERROR]\tDatabase port cannot be read.");
}

// Using Express for request and response handling, CORS to interact with our frontend, JSON to store and transfer credentials, and the API pathway to authentication.
const focalSrv = Express();
focalSrv.use(cors());
focalSrv.use(Express.json());
focalSrv.use("/api/auth", authentication);
focalSrv.use("/api/dist", imageDistribution);

// TESTING PURPOSES
focalSrv.get("/auth-test", authToken, (req: AuthRequest, res) => {
    res.json({
        message: "Successfully used middleware to properly authenticate yourself to the Focal server.",
        user: req.user
    });
});

focalSrv.use("/api/profile", profile);
// The last step, our server is setup and now ready to accept connections.
focalSrv.listen(PORT, () => {
    console.log(`[SERVER]\tServer is listening on http://localhost:${PORT}`);
});

export default focalSrv;