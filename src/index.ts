import { Context, h, Schema } from 'koishi'
import getKfcMenu from './kfc'
import regions from './regions.json'
import type {} from 'koishi-plugin-cron'

export const name = 'kfc-v50'

export interface Config {
    city: string
    groups: string[]
}

export const Config: Schema<Config> = Schema.object({
    city: Schema.string().description('默认城市(用于推送)').default('北京'),
    groups: Schema.array(Schema.string()).description('接收通知的群组列表，格式为 平台:群组ID'),
})

export const inject = ['database', 'cron']

export function apply(ctx: Context, config: Config) {
    ctx.cron('31 9 * * 4,5', async () => {
        if (!config.groups?.length) return
        const location = regions[config.city] || regions[`${config.city}市`]
        if (!location) return
        const { store, menu } = await getKfcMenu(location)

        switch (getWeekday()) {
            case 4: {
                const thursdayMenu = menu.filter(({ dayOfWeek }) => !dayOfWeek[0] && !dayOfWeek[1] && !dayOfWeek[2] && dayOfWeek[3] && !dayOfWeek[5] && !dayOfWeek[6])

                if (!thursdayMenu.length) return

                ctx.broadcast(config.groups, h.text(`${store.city} ${store.name}\n\n疯狂星期四菜单：\n${thursdayMenu.filter(item => !item.disabled).map(item => `${item.name.replace(/（/g, '(').replace(/）/g, ')')} ${item.price}`).join('\n')}\n\n使用 /kfc 城市 获取其他城市菜单`))
                break
            }
            case 5: {
                const fridayMenu = menu.filter(({ dayOfWeek }) => !dayOfWeek[0] && !dayOfWeek[1] && !dayOfWeek[2] && dayOfWeek[3] && dayOfWeek[4] && !dayOfWeek[5] && !dayOfWeek[6])

                if (!fridayMenu.length) return

                ctx.broadcast(config.groups, h.text(`${store.city} ${store.name}\n\n连疯两天菜单：\n${fridayMenu.filter(item => !item.disabled).map(item => `${item.name.replace(/（/g, '(').replace(/）/g, ')')} ${item.price}`).join('\n')}\n\n使用 /kfc 城市 获取其他城市菜单`))
                break
            }
            default:
        }
    })

    ctx.command('kfc <city>', '获取肯德基菜单')
        .action(async ({ session }, city) => {
            if (!city) return '请输入城市'
            const location = regions[city] || regions[`${city}市`]
            if (!location) return '城市信息获取失败'
            const { store, menu } = await getKfcMenu(location)

            switch (getWeekday()) {
                case 4: {
                    const thursdayMenu = menu.filter(({ dayOfWeek }) => !dayOfWeek[0] && !dayOfWeek[1] && !dayOfWeek[2] && dayOfWeek[3] && !dayOfWeek[5] && !dayOfWeek[6])

                    if (!thursdayMenu.length) return h.text(`${store.city} ${store.name}\n\n未获取到疯狂星期四菜单`)

                    return h.text(`${store.city} ${store.name}\n\n疯狂星期四菜单：\n${thursdayMenu.filter(item => !item.disabled).map(item => `${item.name.replace(/（/g, '(').replace(/）/g, ')')} ${item.price}`).join('\n')}`)
                }
                case 5: {
                    const fridayMenu = menu.filter(({ dayOfWeek }) => !dayOfWeek[0] && !dayOfWeek[1] && !dayOfWeek[2] && dayOfWeek[3] && dayOfWeek[4] && !dayOfWeek[5] && !dayOfWeek[6])

                    if (!fridayMenu.length) return h.text(`${store.city} ${store.name}\n\n未获取到连疯两天菜单`)

                    return h.text(`${store.city} ${store.name}\n\n连疯两天菜单：\n${fridayMenu.filter(item => !item.disabled).map(item => `${item.name.replace(/（/g, '(').replace(/）/g, ')')} ${item.price}`).join('\n')}`)
                }
                default: {
                    return '今天不是星期四'
                }
            }
        })
}

export function getWeekday() {
    const now = new Date()
    const utc = now.getTime() + now.getTimezoneOffset() * 60000
    const cst = new Date(utc + 8 * 3600000)
    return cst.getDay()
}
