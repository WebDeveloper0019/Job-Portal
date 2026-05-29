import { createServer} from 'http';
import app from './app.js';


const port = process.env.PORT || 5000;
const httpServer = createServer(app)
 


httpServer.listen(port,()=>{
    console.log(`server is running on http://localhost:${port}`)
})