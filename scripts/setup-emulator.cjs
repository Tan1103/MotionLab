const e = require('@aiot-toolkit/emulator')
const path = require('node:path')
const fs = require('node:fs')
const m = new e.VvdManager({sdkHome:e.defaultSDKHome, vvdHome:e.defaultVvdHome})
const name = 'Vela_Band10Pro'
const imageType = 'vela-watch-5.0'
async function setup() {
  const imageDir = path.join(e.defaultSDKHome, e.SDKParts.SYSTEM_IMAGES, imageType)
  if ((await m.hasSDKPartUpdate()).length || !fs.existsSync(imageDir)) {
    const download = await m.downloadSDK({imageTypeArr:[imageType], force:false, parallelDownloads:3, cliProgress:false})
    await download.downlodPromise
  }
  if (!fs.existsSync(imageDir)) throw Error('Missing image: ' + imageDir)
  const skin = (await m.getVelaSkinList()).find(item => item.name === 'xiaomi_band_pro')
  if (!skin) throw Error('Missing xiaomi_band_pro skin')
  const config = path.join(e.defaultVvdHome, name+'.vvd', 'config.ini')
  if (!fs.existsSync(config) || fs.readFileSync(config, 'utf8').includes('hw.device.flavor=undefined')) {
    m.createVvd({name, skin:skin.name, 'skin.path':skin.path, ...skin.info.props, arch:e.IVvdArchType.arm, imageDir, imageType, customLcdRadius:''})
  }
  console.log(m.getVvdDir(name))
}
setup().catch(err=>{ console.error(err); process.exitCode=1 })
