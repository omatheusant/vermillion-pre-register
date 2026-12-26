import { register, send } from '../register.js'
import * as store from '../blob.js'

export default async function handler(req,res) {
  try {
    await register(req,res,store)
  } catch(error) {
    console.error('Falha no pré-registro', error.name)
    send(res,503,{})
  }
}
