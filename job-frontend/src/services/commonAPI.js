import axios from "axios";

const commonAPI =async(httpMethod,url,reqBody,reqHeaders)=>{
    const reqConfig={
        method:httpMethod,
        url,
        data:reqBody,
        headers:reqHeaders
    }
    //API call using axios
    return await axios(reqConfig).then(res=>{
        return res
    })
    .catch(err=>{
        throw err
    })
}
export default commonAPI