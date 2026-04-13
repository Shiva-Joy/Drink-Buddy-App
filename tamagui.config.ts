import { config } from '@tamagui/config'
import { createTamagui } from 'tamagui'

const appConfig = createTamagui(config)

export type Conf = typeof appConfig

declare module 'tamagui' {
  interface TamaguiCustomConfig extends Conf {}
}

export default appConfig
