// The 5.0 image can spend longer than the CLI's 8s limit initializing the debugger.
const path = require('node:path')
const { Vela5Instance } = require('../node_modules/@aiot-toolkit/emulator/lib/instance/vela5')
const start = Vela5Instance.prototype.startApp
Vela5Instance.prototype.startApp = async function (...args) {
  try {
    return await start.apply(this, args)
  } catch (error) {
    if (error !== 'Timeout') throw error
    console.warn('等待 Vela 镜像完成初始化…')
    await new Promise((resolve, reject) => {
      const finish = line => {
        if (!Vela5Instance.appStartedFlag.test(line)) return
        clearTimeout(timer)
        this.stdoutReadline.off('line', finish)
        console.log('Vela 应用启动成功')
        resolve()
      }
      const timer = setTimeout(() => {
        this.stdoutReadline.off('line', finish)
        reject(new Error('Vela 应用启动超时'))
      }, 60000)
      this.stdoutReadline.on('line', finish)
    })
  }
}
process.env.PATH = [path.join(require('node:os').homedir(),'Library/Android/sdk/platform-tools'), process.env.PATH, path.resolve('node_modules/@aiot-toolkit/emulator/node_modules/@miwt/adb/bin/mac')].join(path.delimiter)
process.argv.splice(2,0,'start')
require('../node_modules/aiot-toolkit/lib/bin.js')
