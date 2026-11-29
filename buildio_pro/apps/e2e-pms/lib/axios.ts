import axios from "axios";

export const e2ePmsClient = axios.create({ timeout: 35000 });
