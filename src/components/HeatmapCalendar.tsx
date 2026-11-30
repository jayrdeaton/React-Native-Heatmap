import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { type LayoutChangeEvent, Pressable as NativePressable, ScrollView, StyleSheet, View } from 'react-native'

import { useStable } from '../hooks/useStable'
import type { HeatmapProps, TooltipData } from '../types'
import { buildDataMap, computeDataRange, mergeColorScale, mergeTheme } from '../utils/colorUtils'
import { buildWeekGrid, getDefaultDateRange, getMonthLabels, getTodayString, parseDate, toDateString } from '../utils/dateUtils'
import { sameDataPoints } from '../utils/equalityUtils'
import { cellPitch, waveStep } from '../utils/layoutUtils'
import { DayLabels } from './DayLabels'
import { MonthLabels } from './MonthLabels'
import { Tooltip } from './Tooltip'
import { WeekColumn } from './WeekColumn'

// The weeks drawn at each idle moment after the first, about as many squares as a budget phone draws without dropping a frame
const WEEKS_A_STEP = 4
// A phone's calendar, for a first idle moment that comes before the calendar has been measured
const UNMEASURED_WIDTH = 360

// Runs at the next idle moment, and returns its cancel. requestIdleCallback replaces InteractionManager (removed from React
// Native 0.88); Safari on web doesn't ship it, so a zero-delay timeout stands in there
function onIdle(run: () => void): () => void {
  if (typeof requestIdleCallback === 'function') {
    const handle = requestIdleCallback(run)
    return () => cancelIdleCallback(handle)
  }
  const handle = setTimeout(run, 0)
  return () => clearTimeout(handle)
}

// Runs at the idle moment after what's drawn so far has reached the screen, and returns its cancel. On Android a screen's views
// are built on the main thread, and weeks handed over before it has drawn are built before it can: the first frame is the one
// that builds what was just drawn, the second the one after it's shown
function onShown(run: () => void): () => void {
  let cancel = () => cancelAnimationFrame(frame)
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => (cancel = onIdle(run)))
  })
  return () => cancel()
}

export function HeatmapCalendar({ data: dataProp, startDate: startDateProp, endDate: endDateProp, color, colorScale: colorScaleProp, theme: themeProp, cellMode = 'solid', colorScheme, autoScale = true, showMonthLabels = true, showDayLabels = true, onDayPress, onSelectionChange, selectedDate: selectedDateProp, minDate, renderTooltip, renderCell, animated = false, animationDirection = 'rtl', animationDuration = 350, todayPulses, scrollEnabled = true, onEndReached, onEndReachedThreshold = 0.1, tooltipLabel, tooltipEmptyLabel, pressable, timeZone = 'local' }: HeatmapProps) {
  const Pressable = pressable ?? NativePressable
  // The weeks drawn so far, counted from the newest
  const [drawnWeeks, setDrawnWeeks] = useState(0)
  const [ownSelectedDate, setOwnSelectedDate] = useState<string | null>(null)
  // A host passing selectedDate owns the selection; otherwise the calendar keeps its own
  const controlled = selectedDateProp !== undefined
  const selectedDate = controlled ? selectedDateProp : ownSelectedDate

  // The grid is built from days, so it's keyed on them rather than on the Dates: a host passing a new Date for the same
  // day each render (endDate={new Date()} reads naturally) would otherwise rebuild it, and every column, on every render.
  // Which days they are is read on timeZone's clock
  const startDay = startDateProp && toDateString(startDateProp, timeZone)
  const endDay = endDateProp && toDateString(endDateProp, timeZone)
  // Read each render, not once: a calendar drawn again after midnight moves today on (a string, so the week columns'
  // memo holds until it does)
  const today = getTodayString(timeZone)
  const data = useStable(dataProp, sameDataPoints)

  const colorScale = useMemo(() => mergeColorScale(colorScaleProp, colorScheme, color), [colorScaleProp, colorScheme, color])
  const theme = useMemo(() => mergeTheme(themeProp, colorScheme), [themeProp, colorScheme])
  const dataMap = useMemo(() => buildDataMap(data), [data])
  const dataRange = useMemo(() => (autoScale ? computeDataRange(data) : undefined), [autoScale, data])
  // Without endDate the grid is the year ending today, so it moves on with today rather than leaving it past the end
  const weeks = useMemo(() => {
    const defaults = getDefaultDateRange(timeZone)
    return buildWeekGrid(startDay ? parseDate(startDay, timeZone) : defaults.startDate, parseDate(endDay ?? today, timeZone), timeZone)
  }, [startDay, endDay, today, timeZone])
  const monthLabels = useMemo(() => getMonthLabels(weeks), [weeks])

  const handleScroll = useCallback(
    (event: { nativeEvent: { contentOffset: { x: number }; contentSize: { width: number }; layoutMeasurement: { width: number } } }) => {
      if (!onEndReached) return
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent
      const distanceFromEnd = contentSize.width - layoutMeasurement.width - contentOffset.x
      const threshold = contentSize.width * onEndReachedThreshold
      if (distanceFromEnd <= threshold) onEndReached()
    },
    [onEndReached, onEndReachedThreshold]
  )

  // The tooltip shows the selected day as the data has it now, so it follows new data and a host's selection alike
  const tooltip = useMemo<TooltipData | null>(() => {
    if (!selectedDate) return null
    const point = dataMap.get(selectedDate)
    return { date: selectedDate, value: point?.value ?? 0, metadata: point?.metadata }
  }, [selectedDate, dataMap])

  // A tap asks for a day (or null). Controlled, the host hears it and decides; otherwise the calendar takes it
  const select = useCallback(
    (date: string | null) => {
      if (date === selectedDate) return
      if (controlled) onSelectionChange?.(date)
      else setOwnSelectedDate(date)
    },
    [controlled, selectedDate, onSelectionChange]
  )

  // Every cell's press handler, which never changes: it reads the selection, data and callbacks as they are at the tap.
  // One that changed with them handed every cell a new onPress, past HeatmapCell's memo, so a tap (or a host's inline
  // onDayPress) redrew every cell where only the outlined ones change
  const latestRef = useRef({ select, selectedDate, dataMap, onDayPress })
  useLayoutEffect(() => {
    latestRef.current = { select, selectedDate, dataMap, onDayPress }
  })
  const handleCellPress = useCallback((date: string) => {
    const latest = latestRef.current
    latest.select(latest.selectedDate === date ? null : date)
    latest.onDayPress?.(latest.dataMap.get(date) ?? null, date)
  }, [])

  const dismissTooltip = useCallback(() => select(null), [select])

  // Uncontrolled, the selection is reported from the state itself, so every way it changes (a tap, a second tap, a tap
  // elsewhere) is told once, and a host passing a new callback each render isn't told again
  const reportedDateRef = useRef<string | null>(null)
  useEffect(() => {
    if (controlled || ownSelectedDate === reportedDateRef.current) return
    reportedDateRef.current = ownSelectedDate
    onSelectionChange?.(ownSelectedDate)
  }, [controlled, ownSelectedDate, onSelectionChange])

  const pitch = cellPitch(theme.cellSize, theme.gutterSize)
  const gridHeight = 7 * pitch + (showMonthLabels ? theme.monthLabelHeight : 0)

  // Draws the weeks in view at the first idle moment, so mounting stays cheap, and the older ones a few at a time as the
  // device has more: a year is 365 squares, and a phone shows a third of them. The weeks to come are a blank of their width,
  // so nothing moves as they arrive
  const viewWidthRef = useRef(0)
  const totalWeeks = weeks.length
  useEffect(() => {
    if (drawnWeeks >= totalWeeks) return
    if (drawnWeeks === 0) return onIdle(() => setDrawnWeeks(Math.ceil((viewWidthRef.current || UNMEASURED_WIDTH) / pitch) + 1))
    return onShown(() => setDrawnWeeks(drawnWeeks + WEEKS_A_STEP))
  }, [drawnWeeks, totalWeeks, pitch])

  // The fades' wave crosses the weeks in view in a bounded time, so it's measured by how many fit
  const [viewWidth, setViewWidth] = useState(0)
  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    viewWidthRef.current = event.nativeEvent.layout.width
    setViewWidth(event.nativeEvent.layout.width)
  }, [])
  const blankWeeks = Math.max(0, totalWeeks - drawnWeeks)
  const step = waveStep(animationDuration, Math.ceil(viewWidth / pitch))

  // A tap elsewhere clears the selection, so it's only a press while there's one to clear: a host's pressable (a haptic on
  // touch-down, say) then stays quiet for a tap that does nothing
  return (
    <Pressable onPress={selectedDate ? dismissTooltip : undefined} style={[styles.row, { backgroundColor: theme.backgroundColor }]}>
      {showDayLabels && <DayLabels theme={theme} showMonthLabels={showMonthLabels} />}

      <View style={styles.container} onLayout={handleLayout}>
        <ScrollView horizontal scrollEnabled={scrollEnabled} showsHorizontalScrollIndicator={false} scrollEventThrottle={16} onScroll={handleScroll} style={styles.scrollView}>
          <View style={{ height: gridHeight, transform: [{ scaleX: -1 }] }}>
            {showMonthLabels && <MonthLabels monthLabels={monthLabels} theme={theme} />}
            <View style={styles.row}>
              {blankWeeks > 0 && <View style={{ width: blankWeeks * pitch }} />}
              {weeks.slice(blankWeeks).map((week, i) => (
                <WeekColumn key={totalWeeks - blankWeeks - i} week={week} dataMap={dataMap} colorScale={colorScale} theme={theme} cellMode={cellMode} autoScale={autoScale} dataRange={dataRange} onCellPress={handleCellPress} animated={animated} renderCell={renderCell} columnIndex={blankWeeks + i} totalColumns={totalWeeks} animationDirection={animationDirection} animationDuration={animationDuration} waveStep={step} selectedDate={selectedDate} today={today} todayPulses={todayPulses} minDate={minDate} pressable={pressable} />
              ))}
            </View>
          </View>
        </ScrollView>

        <Tooltip visible={tooltip !== null} data={tooltip} theme={theme} renderTooltip={renderTooltip} tooltipLabel={tooltipLabel} tooltipEmptyLabel={tooltipEmptyLabel} />
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, position: 'relative' },
  row: { flexDirection: 'row' },
  scrollView: { transform: [{ scaleX: -1 }] }
})
