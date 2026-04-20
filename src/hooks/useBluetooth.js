import { useState, useCallback, useRef } from 'react'

// UUIDs FTMS padrão Bluetooth SIG
const FTMS_SERVICE_UUID         = 'fitness_machine'
const INDOOR_BIKE_DATA_UUID     = '00002ad2-0000-1000-8000-00805f9b34fb'
const FTMS_CONTROL_POINT_UUID   = '00002ad9-0000-1000-8000-00805f9b34fb'

/**
 * Parseia o pacote Indoor Bike Data (FTMS spec, seção 4.9.1)
 * Os campos opcionais são indicados pelas flags nos primeiros 2 bytes.
 */
function parseIndoorBikeData(dataView) {
  const flags = dataView.getUint16(0, true)
  let offset = 2
  const data = {}

  // Bit 0: More Data (se 0, Instantaneous Speed está presente)
  if (!(flags & 0x0001)) {
    data.speed = dataView.getUint16(offset, true) / 100 // 0.01 km/h → km/h
    offset += 2
  }

  // Bit 1: Average Speed
  if (flags & 0x0002) {
    data.avgSpeed = dataView.getUint16(offset, true) / 100
    offset += 2
  }

  // Bit 2: Instantaneous Cadence
  if (flags & 0x0004) {
    data.cadence = dataView.getUint16(offset, true) / 2 // 0.5 RPM → RPM
    offset += 2
  }

  // Bit 3: Average Cadence
  if (flags & 0x0008) {
    data.avgCadence = dataView.getUint16(offset, true) / 2
    offset += 2
  }

  // Bit 4: Total Distance (uint24)
  if (flags & 0x0010) {
    const lo = dataView.getUint16(offset, true)
    const hi = dataView.getUint8(offset + 2)
    data.distance = ((hi << 16) | lo) / 1000 // metros → km
    offset += 3
  }

  // Bit 5: Resistance Level
  if (flags & 0x0020) {
    data.resistance = dataView.getInt16(offset, true)
    offset += 2
  }

  // Bit 6: Instantaneous Power
  if (flags & 0x0040) {
    data.power = dataView.getInt16(offset, true) // Watts
    offset += 2
  }

  // Bit 7: Average Power
  if (flags & 0x0080) {
    data.avgPower = dataView.getInt16(offset, true)
    offset += 2
  }

  // Bit 8: Total Energy / Energy per Hour / Energy per Minute
  if (flags & 0x0100) {
    data.calories    = dataView.getUint16(offset, true)
    data.energyPerHour   = dataView.getUint16(offset + 2, true)
    data.energyPerMinute = dataView.getUint8(offset + 4)
    offset += 5
  }

  // Bit 9: Heart Rate
  if (flags & 0x0200) {
    data.heartRate = dataView.getUint8(offset)
    offset += 1
  }

  // Bit 10: Metabolic Equivalent
  if (flags & 0x0400) {
    data.met = dataView.getUint8(offset) / 10
    offset += 1
  }

  // Bit 11: Elapsed Time
  if (flags & 0x0800) {
    data.elapsedTime = dataView.getUint16(offset, true) // segundos
    offset += 2
  }

  // Bit 12: Remaining Time
  if (flags & 0x1000) {
    data.remainingTime = dataView.getUint16(offset, true)
    offset += 2
  }

  return data
}

export function useBluetooth() {
  const [status, setStatus]         = useState('disconnected') // disconnected | connecting | connected | error
  const [data, setData]             = useState(null)
  const [errorMsg, setErrorMsg]     = useState(null)

  const deviceRef          = useRef(null)
  const characteristicRef  = useRef(null)
  const onDataCallbackRef  = useRef(null)

  // Registra callback externo para receber cada ponto de dado
  const onData = useCallback((fn) => {
    onDataCallbackRef.current = fn
  }, [])

  const connect = useCallback(async () => {
    if (!navigator.bluetooth) {
      setErrorMsg('Web Bluetooth não disponível. Use o Google Chrome.')
      setStatus('error')
      return
    }

    try {
      setStatus('connecting')
      setErrorMsg(null)

      const device = await navigator.bluetooth.requestDevice({
        filters: [{ services: [FTMS_SERVICE_UUID] }],
        optionalServices: [FTMS_SERVICE_UUID],
      })

      deviceRef.current = device

      device.addEventListener('gattserverdisconnected', () => {
        setStatus('disconnected')
        setData(null)
      })

      const server      = await device.gatt.connect()
      const service     = await server.getPrimaryService(FTMS_SERVICE_UUID)
      const characteristic = await service.getCharacteristic(INDOOR_BIKE_DATA_UUID)

      characteristicRef.current = characteristic

      characteristic.addEventListener('characteristicvaluechanged', (event) => {
        const parsed = parseIndoorBikeData(event.target.value)
        // Faz merge com os dados anteriores para não perder campos
        // que não vieram neste pacote (alguns dispositivos alternam pacotes)
        setData(prev => ({ ...prev, ...parsed }))
        if (onDataCallbackRef.current) {
          onDataCallbackRef.current(parsed)
        }
      })

      await characteristic.startNotifications()
      setStatus('connected')
    } catch (err) {
      if (err.name === 'NotFoundError') {
        // Usuário cancelou o seletor de dispositivos
        setStatus('disconnected')
      } else {
        setErrorMsg(err.message || 'Erro ao conectar com a bike.')
        setStatus('error')
      }
    }
  }, [])

  const disconnect = useCallback(async () => {
    try {
      if (characteristicRef.current) {
        await characteristicRef.current.stopNotifications()
      }
      if (deviceRef.current?.gatt?.connected) {
        deviceRef.current.gatt.disconnect()
      }
    } catch (_) {
      // ignora erros ao desconectar
    }
    deviceRef.current         = null
    characteristicRef.current = null
    setStatus('disconnected')
    setData(null)
  }, [])

  return { status, data, errorMsg, connect, disconnect, onData }
}
