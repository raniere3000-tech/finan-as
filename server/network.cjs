async function readText(response,limit){
 if(!response.body){const text=await response.text();if(Buffer.byteLength(text)>limit)throw Error("Resposta acima do limite.");return text;}
 const chunks=[];let size=0;
 for await(const chunk of response.body){size+=chunk.byteLength;if(size>limit)throw Error("Resposta acima do limite.");chunks.push(Buffer.from(chunk));}
 return Buffer.concat(chunks).toString("utf8");
}
module.exports={readText};
