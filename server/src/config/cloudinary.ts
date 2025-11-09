import { v2 as cloudinary } from 'cloudinary'
import { ConfigManager } from './index'

const config = ConfigManager.getInstance()

cloudinary.config({
  cloud_name: config.get('cloudinaryCloudName'),
  api_key: config.get('cloudinaryApiKey'),
  api_secret: config.get('cloudinaryApiSecret'),
})

export { cloudinary }
export default cloudinary
