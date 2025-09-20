interface Address {
    address: string
    latitude: number
    longitude: number
}

interface Store {
    city: string
    name: string
    startTime: string
    endTime: string
    address: string
    latitude: number
    longitude: number
    distance: number
}

interface Menu {
    category: string
    name: string
    disabled: boolean
    dayOfWeek: [boolean, boolean, boolean, boolean, boolean, boolean, boolean]
    price: string
    description: string
}

export default async function getKfcMenu(location: {
    latitude: number
    longitude: number
}) {
    const URL = 'https://delivery.4008823823.com.cn/delivery-portal/api/v2/init/combine/delivery'
    const resp = await fetch(URL, {
        method: 'POST',
        headers: {
            'Cache-Control': 'no-cache',
            'User-Agent': 'Android KFCSuperApp,6.26.0,rn-0.68.5,kfc-ordering-delivery,7b684a35e16b97c2b048dd37e40813d6a8cac0b8,v164,14,XiaoMi 16',
            'Content-Type': 'application/json',
            'Accept-Encoding': 'gzip, deflate, br',
        },
        body: JSON.stringify({
            'portalType': 'kfc_delivery_supperappRN',
            'portalSource': 'KFC_RN',
            'channelName': 'MWOS_SUPERAPPRN',
            'channelId': '71',
            'brand': 'KFC',
            'business': 'delivery',
            'clientVersion': 'v5.910(70686935)',
            'fversion': '250723',
            'versionNum': '5',
            'body': { 'geoLocation': { 'lng': location.longitude, 'lat': location.latitude } },
            'addressAndStoreEarly': {},
        }),
    })
    if (resp.status !== 200) throw new Error('Failed to get KFC menu')
    const { code, data } = await resp.json()
    if (code !== 0) throw new Error('Failed to get KFC menu')
    const address: Address = {
        address: data.dataAddr.addressCombine.mainAddress,
        latitude: +data.dataAddr.addressCombine.latitude,
        longitude: +data.dataAddr.addressCombine.longitude,
    }
    const store: Store = {
        city: data.dataAddr.webNearestStore.store.cityName,
        name: data.dataAddr.webNearestStore.store.storename,
        startTime: data.dataAddr.webNearestStore.store.starttime,
        endTime: data.dataAddr.webNearestStore.store.endtime,
        address: data.dataAddr.webNearestStore.store.address,
        latitude: +data.dataAddr.webNearestStore.store.lat,
        longitude: +data.dataAddr.webNearestStore.store.lng,
        distance: data.dataAddr.webNearestStore.store.distance,
    }
    const menu: Menu[] = []
    const fillMenu = (data: any, category = '') => {
        if (category) category += ' - '
        category += data.nameCn
        if (data.childClassList?.length) {
            for (const item of data.childClassList) {
                fillMenu(item, category)
            }
        }
        if (data.menuList?.length) {
            for (const item of data.menuList) {
                menu.push({
                    category,
                    name: item.showNameCn.replace(/BBN/g, ''),
                    disabled: false,
                    dayOfWeek: getDayOfWeek(item.dayOfWeek),
                    price: +item.priceMethod === 3 ? 'N/A' : item.priceStartFlag === '1' ? `￥${+item.price / 100}+` : `￥${+item.price / 100}`,
                    description: item.descCn,
                })
            }
        }
        if (data.disabledMenuList?.length) {
            for (const item of data.disabledMenuList) {
                menu.push({
                    category,
                    name: item.showNameCn.replace(/BBN/g, ''),
                    disabled: true,
                    dayOfWeek: getDayOfWeek(item.dayOfWeek),
                    price: +item.priceMethod === 3 ? 'N/A' : `￥${+item.price / 100}`,
                    description: item.descCn,
                })
            }
        }
    }
    for (const item of data.dataMenu.menuData) {
        fillMenu(item)
    }
    return {
        address,
        store,
        menu,
    }
}

function getDayOfWeek(input: string): [boolean, boolean, boolean, boolean, boolean, boolean, boolean] {
    const dayOfWeek: boolean[] = []
    for (let i = 0; i < 7; i++) {
        dayOfWeek[i] = input[i] === '1'
    }
    return [dayOfWeek[1], dayOfWeek[2], dayOfWeek[3], dayOfWeek[4], dayOfWeek[5], dayOfWeek[6], dayOfWeek[0]]
}
