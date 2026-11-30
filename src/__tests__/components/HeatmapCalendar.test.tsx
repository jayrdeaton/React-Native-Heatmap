import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import React, { useEffect } from 'react'
import * as ReactNative from 'react-native'
import { Animated } from 'react-native'
import * as svg from 'react-native-svg'

import Heatmap from '../../index'
import type { DataPoint } from '../../types'
import * as dateUtils from '../../utils/dateUtils'
import { feedback, FeedbackPressable } from '../feedbackPressable'

const SAMPLE_DATA: DataPoint[] = [
  { date: '2026-01-15', value: 3 },
  { date: '2026-02-20', value: 12 },
  { date: '2026-03-01', value: 1 },
  { date: '2026-05-17', value: 20 }
]

const FIXED_START = new Date(2025, 4, 17)
const FIXED_END = new Date(2026, 4, 17)

// The calendar's own Pressable, around everything: a tap there reaches no day
const outside = (container: HTMLElement) => container.firstElementChild as HTMLElement

describe('Heatmap.Calendar', () => {
  it('renders without throwing', () => {
    expect(() => {
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} />)
    }).not.toThrow()
  })

  it('renders with empty data', () => {
    expect(() => {
      render(<Heatmap.Calendar data={[]} startDate={FIXED_START} endDate={FIXED_END} />)
    }).not.toThrow()
  })

  it('renders with cellMode solid', () => {
    expect(() => {
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} cellMode='solid' />)
    }).not.toThrow()
  })

  it('renders with cellMode gradient', () => {
    expect(() => {
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} cellMode='gradient' />)
    }).not.toThrow()
  })

  it('renders with cellMode density', () => {
    expect(() => {
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} cellMode='density' />)
    }).not.toThrow()
  })

  it('renders with showMonthLabels false', () => {
    expect(() => {
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} showMonthLabels={false} />)
    }).not.toThrow()
  })

  it('renders with showDayLabels false', () => {
    expect(() => {
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} showDayLabels={false} />)
    }).not.toThrow()
  })

  it('renders with custom theme', () => {
    expect(() => {
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} theme={{ cellSize: 20, gutterSize: 4, backgroundColor: '#000' }} />)
    }).not.toThrow()
  })

  it('renders with custom colorScale', () => {
    expect(() => {
      render(
        <Heatmap.Calendar
          data={SAMPLE_DATA}
          startDate={FIXED_START}
          endDate={FIXED_END}
          colorScale={{
            thresholds: [1, 5, 10],
            colors: ['#eee', '#aaa', '#555', '#111'],
            emptyColor: '#eee'
          }}
        />
      )
    }).not.toThrow()
  })

  it('calls onDayPress when provided', () => {
    const onPress = jest.fn()
    const { container } = render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} onDayPress={onPress} />)
    expect(container).toBeTruthy()
  })

  it("dims the days before minDate and doesn't press them", async () => {
    const onDayPress = jest.fn()
    render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} minDate='2026-02-01' onDayPress={onDayPress} />)
    const before = await screen.findByLabelText('2026-01-15: unavailable')
    fireEvent.click(before)
    expect(onDayPress).not.toHaveBeenCalled()
    fireEvent.click(screen.getByLabelText('2026-02-20: 12 events'))
    expect(onDayPress).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-02-20' }), '2026-02-20')
  })

  it('accepts animated prop without throwing', () => {
    expect(() => {
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} animated={true} />)
    }).not.toThrow()
  })

  it('uses default date range when no dates provided', () => {
    expect(() => {
      render(<Heatmap.Calendar data={[]} />)
    }).not.toThrow()
  })

  it('accepts renderTooltip prop', () => {
    const renderTooltip = jest.fn(() => null)
    expect(() => {
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} renderTooltip={renderTooltip} />)
    }).not.toThrow()
  })

  it('renders with cellMode stacked', () => {
    const dataWithSegments: DataPoint[] = [
      {
        date: '2026-05-17',
        value: 10,
        segments: [
          { color: '#40c463', value: 6 },
          { color: '#216e39', value: 4 }
        ]
      }
    ]
    expect(() => {
      render(<Heatmap.Calendar data={dataWithSegments} startDate={FIXED_START} endDate={FIXED_END} cellMode='stacked' />)
    }).not.toThrow()
  })

  it('renders with cellMode dots', () => {
    const dataWithSegments: DataPoint[] = [
      {
        date: '2026-05-17',
        value: 10,
        segments: [
          { color: '#40c463', value: 6 },
          { color: '#216e39', value: 4 }
        ]
      }
    ]
    expect(() => {
      render(<Heatmap.Calendar data={dataWithSegments} startDate={FIXED_START} endDate={FIXED_END} cellMode='dots' />)
    }).not.toThrow()
  })

  it('renders with cellMode priority', () => {
    const dataWithSegments: DataPoint[] = [
      {
        date: '2026-05-17',
        value: 10,
        segments: [
          { color: '#40c463', value: 6 },
          { color: '#216e39', value: 4 }
        ]
      }
    ]
    expect(() => {
      render(<Heatmap.Calendar data={dataWithSegments} startDate={FIXED_START} endDate={FIXED_END} cellMode='priority' />)
    }).not.toThrow()
  })

  it('accepts tooltipLabel and tooltipEmptyLabel props', () => {
    expect(() => {
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} tooltipLabel='workout' tooltipEmptyLabel='Rest day' />)
    }).not.toThrow()
  })

  it('accepts renderCell prop', () => {
    const renderCell = jest.fn(() => null)
    expect(() => {
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} renderCell={renderCell} />)
    }).not.toThrow()
  })

  it('accepts onEndReached prop', () => {
    const onEndReached = jest.fn()
    expect(() => {
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} onEndReached={onEndReached} />)
    }).not.toThrow()
  })

  it('renders with autoScale disabled', () => {
    expect(() => {
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} autoScale={false} />)
    }).not.toThrow()
  })

  it('accepts todayBorderColor via theme', () => {
    expect(() => {
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} theme={{ todayBorderColor: 'blue' }} />)
    }).not.toThrow()
  })

  // What a host can easily make afresh each render: endDate={new Date()}, or data mapped from its own rows. Equal
  // values keep the grid and the cells drawn from them, so the host doesn't have to memoize them to stay cheap
  describe('values made afresh each render', () => {
    afterEach(() => jest.restoreAllMocks())

    it("doesn't rebuild the grid for new Dates on the same days, and does for another day", () => {
      const build = jest.spyOn(dateUtils, 'buildWeekGrid')
      const { rerender } = render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={new Date(2025, 4, 17, 8)} endDate={new Date(2026, 4, 17, 9)} />)
      rerender(<Heatmap.Calendar data={SAMPLE_DATA} startDate={new Date(2025, 4, 17, 20, 30)} endDate={new Date(2026, 4, 17, 23, 59)} />)
      expect(build).toHaveBeenCalledTimes(1)
      rerender(<Heatmap.Calendar data={SAMPLE_DATA} startDate={new Date(2025, 4, 17, 20, 30)} endDate={new Date(2026, 4, 18)} />)
      expect(build).toHaveBeenCalledTimes(2)
    })

    it('shows the end day whatever the times, a start later in its day than the end included', async () => {
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={new Date(2026, 0, 10, 18)} endDate={new Date(2026, 0, 15, 9)} />)
      expect(await screen.findByLabelText('2026-01-15: 3 events')).toBeTruthy()
    })

    it('keeps its cells for data made afresh with the same points, and redraws them when a point changes', async () => {
      const renderCell = jest.fn(() => null)
      const copy = () => SAMPLE_DATA.map((point) => ({ ...point, segments: [{ color: '#216e39', value: point.value }], metadata: { source: 'logs' } }))
      const { rerender } = render(<Heatmap.Calendar data={copy()} startDate={FIXED_START} endDate={FIXED_END} renderCell={renderCell} />)
      await screen.findByLabelText('2026-01-15: 3 events')
      renderCell.mockClear()

      rerender(<Heatmap.Calendar data={copy()} startDate={FIXED_START} endDate={FIXED_END} renderCell={renderCell} />)
      expect(renderCell).not.toHaveBeenCalled()

      rerender(<Heatmap.Calendar data={copy().map((point) => (point.date === '2026-01-15' ? { ...point, value: 4 } : point))} startDate={FIXED_START} endDate={FIXED_END} renderCell={renderCell} />)
      expect(renderCell).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-01-15', value: 4 }), '2026-01-15')
      expect(screen.getByLabelText('2026-01-15: 4 events')).toBeTruthy()
    })
  })

  // The mock's View measures 300pt wide: 10pt cells step 14pt, so 22 weeks are in view, and the wave crosses them in
  // 420ms (1.2 animationDurations), 20ms a week, where it would take 35ms a week at full step
  describe('the fade wave', () => {
    afterEach(() => jest.restoreAllMocks())

    it('crosses the weeks in view in at most 1.2 animationDurations, from today', async () => {
      const timing = jest.spyOn(Animated, 'timing')
      const theme = { cellSize: 10, gutterSize: 2 }
      const { rerender } = render(<Heatmap.Calendar animated data={[]} startDate={FIXED_START} endDate={FIXED_END} theme={theme} />)
      await screen.findByLabelText('2026-05-17: 0 events')
      timing.mockClear()

      // The newest week, and two weeks before it
      rerender(
        <Heatmap.Calendar
          animated
          data={[
            { date: '2026-05-17', value: 4 },
            { date: '2026-05-03', value: 2 }
          ]}
          startDate={FIXED_START}
          endDate={FIXED_END}
          theme={theme}
        />
      )
      expect(timing.mock.calls.map(([, config]) => config.delay).sort()).toEqual([0, 40])
    })
  })

  // A cell's onPress never changes, so only the cells a tap changes (their outline) draw again
  describe('redrawing on a tap', () => {
    const drawnDates = (renderCell: jest.Mock) => renderCell.mock.calls.map(([, date]) => date).sort()

    it('redraws only the days whose outline changes', async () => {
      const renderCell = jest.fn((_point: DataPoint | null, _date: string) => null)
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} renderCell={renderCell} onDayPress={jest.fn()} />)
      const january = await screen.findByLabelText('2026-01-15: 3 events')

      renderCell.mockClear()
      fireEvent.click(january)
      expect(drawnDates(renderCell)).toEqual(['2026-01-15'])

      renderCell.mockClear()
      fireEvent.click(screen.getByLabelText('2026-02-20: 12 events'))
      expect(drawnDates(renderCell)).toEqual(['2026-01-15', '2026-02-20'])
    })

    it('redraws nothing for new callbacks, and a tap reaches the newest ones', async () => {
      const renderCell = jest.fn((_point: DataPoint | null, _date: string) => null)
      const firstOnDayPress = jest.fn()
      const { rerender } = render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} renderCell={renderCell} onDayPress={firstOnDayPress} />)
      await screen.findByLabelText('2026-01-15: 3 events')

      renderCell.mockClear()
      const onDayPress = jest.fn()
      const onSelectionChange = jest.fn()
      rerender(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} renderCell={renderCell} onDayPress={onDayPress} onSelectionChange={onSelectionChange} />)
      expect(renderCell).not.toHaveBeenCalled()

      fireEvent.click(screen.getByLabelText('2026-01-15: 3 events'))
      expect(onDayPress).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-01-15' }), '2026-01-15')
      expect(onSelectionChange).toHaveBeenCalledWith('2026-01-15')
      expect(firstOnDayPress).not.toHaveBeenCalled()
    })

    it('reads the selection at the tap, so a second tap on a host-selected day clears it', async () => {
      const onSelectionChange = jest.fn()
      const { rerender } = render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} selectedDate={null} onSelectionChange={onSelectionChange} />)
      rerender(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} selectedDate='2026-02-20' onSelectionChange={onSelectionChange} />)
      fireEvent.click(await screen.findByLabelText('2026-02-20: 12 events'))
      expect(onSelectionChange).toHaveBeenLastCalledWith(null)
    })
  })

  // The grid waits for the first idle moment: requestIdleCallback where the runtime has it
  // (React Native, Chrome), a zero-delay timeout where it doesn't (Safari on web). The weeks in view come first (the mocked View
  // measures 300pt, so 18 of them) and the older ones 4 at a time.
  describe('deferred grid render', () => {
    const CELL_LABEL = '2026-05-17: 20 events'
    const originalRequestIdleCallback = globalThis.requestIdleCallback
    const originalCancelIdleCallback = globalThis.cancelIdleCallback

    function removeIdleCallbacks() {
      delete (globalThis as { requestIdleCallback?: unknown }).requestIdleCallback
      delete (globalThis as { cancelIdleCallback?: unknown }).cancelIdleCallback
    }

    // Unmounts first (RTL's own cleanup runs after this hook) so the effect's cleanup still
    // sees the stubs. jsdom has no idle callbacks today, so this usually just removes them.
    afterEach(() => {
      cleanup()
      removeIdleCallbacks()
      if (typeof originalRequestIdleCallback === 'function') Object.assign(globalThis, { requestIdleCallback: originalRequestIdleCallback, cancelIdleCallback: originalCancelIdleCallback })
      jest.useRealTimers()
    })

    describe('with requestIdleCallback', () => {
      let idleCallback: IdleRequestCallback | undefined
      let frames: FrameRequestCallback[] = []
      const originalFrames = { requestAnimationFrame: globalThis.requestAnimationFrame, cancelAnimationFrame: globalThis.cancelAnimationFrame }
      const frame = () => act(() => frames.splice(0).forEach((callback) => callback(0)))
      const idle = () => act(() => idleCallback?.({ didTimeout: false, timeRemaining: () => 50 }))
      // The weeks in view, then each step: the frames that put what's drawn on screen, and an idle moment
      const step = () => {
        frame()
        frame()
        idle()
      }

      afterEach(() => Object.assign(globalThis, originalFrames))

      beforeEach(() => {
        idleCallback = undefined
        frames = []
        globalThis.requestAnimationFrame = (callback) => frames.push(callback)
        globalThis.cancelAnimationFrame = jest.fn()
        globalThis.requestIdleCallback = jest.fn((callback: IdleRequestCallback) => {
          idleCallback = callback
          return 7
        })
        globalThis.cancelIdleCallback = jest.fn()
      })

      it('draws no cells until the idle callback fires', () => {
        render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} />)
        expect(globalThis.requestIdleCallback).toHaveBeenCalledTimes(1)
        expect(screen.queryByLabelText(CELL_LABEL)).toBeNull()
        idle()
        expect(screen.getByLabelText(CELL_LABEL)).toBeTruthy()
      })

      it('draws the weeks in view first and the older ones a few at a time, in the place they keep', () => {
        const view = jest.spyOn(ReactNative, 'View')
        // The blank the weeks to come take, which nothing else in the calendar is drawn as: a width and no more
        const blank = () =>
          view.mock.calls
            .map(([props]) => props.style as Record<string, number>)
            .filter((style) => style && Object.keys(style).join() === 'width')
            .at(-1)?.width
        render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} />)
        const columns = () => screen.queryAllByLabelText(/^\d{4}-\d{2}-\d{2}: /).length
        idle()
        // 17 full weeks and the Sunday that opens the newest
        expect(columns()).toBe(17 * 7 + 1)
        expect(blank()).toBe((54 - 18) * 18)
        // January is further back than that
        expect(screen.queryByLabelText('2026-01-15: 3 events')).toBeNull()
        // The next wait for these to be on screen: two frames, then an idle moment
        idleCallback = undefined
        frame()
        idle()
        expect(columns()).toBe(17 * 7 + 1)
        frame()
        idle()
        expect(columns()).toBe(21 * 7 + 1)
        expect(blank()).toBe((54 - 22) * 18)
        expect(screen.getByLabelText('2026-01-15: 3 events')).toBeTruthy()
        for (let i = 0; i < 8; i++) step()
        expect(columns()).toBe(366)
        // All drawn, it asks for no more idle moments
        expect(globalThis.requestIdleCallback).toHaveBeenCalledTimes(10)
        view.mockRestore()
      })

      it('keeps the weeks drawn where they are as older ones come in or the range reaches further back', () => {
        const mounts = jest.fn()
        const Day = ({ date }: { date: string }) => {
          useEffect(() => mounts(date), [date])
          return null
        }
        const renderCell = (_: DataPoint | null, date: string) => <Day date={date} />
        const calendar = (start: Date) => <Heatmap.Calendar data={SAMPLE_DATA} startDate={start} endDate={FIXED_END} renderCell={renderCell} />
        const { rerender } = render(calendar(FIXED_START))
        idle()
        for (let i = 0; i < 9; i++) step()
        expect(mounts).toHaveBeenCalledTimes(366)
        mounts.mockClear()
        rerender(calendar(new Date(2025, 3, 20)))
        for (let i = 0; i < 2; i++) step()
        expect(mounts.mock.calls.flat().sort().at(-1)).toBe('2025-05-16')
      })

      it('cancels the pending idle callback on unmount', () => {
        const { unmount } = render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} />)
        unmount()
        expect(globalThis.cancelIdleCallback).toHaveBeenCalledWith(7)
      })
    })

    describe('without requestIdleCallback', () => {
      beforeEach(() => {
        removeIdleCallbacks()
        jest.useFakeTimers()
      })

      it('draws no cells until a zero-delay timeout fires', () => {
        render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} />)
        expect(screen.queryByLabelText(CELL_LABEL)).toBeNull()
        act(() => jest.advanceTimersByTime(0))
        expect(screen.getByLabelText(CELL_LABEL)).toBeTruthy()
      })

      it('clears the pending timeout on unmount', () => {
        const { unmount } = render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} />)
        expect(jest.getTimerCount()).toBe(1)
        unmount()
        expect(jest.getTimerCount()).toBe(0)
      })
    })
  })

  describe('handleScroll', () => {
    // jsdom exposes scrollWidth/clientWidth as getter-only properties, so they must be
    // overridden with defineProperty before firing the scroll event (scrollLeft has a real
    // setter and can go through fireEvent's target option).
    function stubScrollMetrics(el: HTMLElement, scrollWidth: number, clientWidth: number) {
      Object.defineProperty(el, 'scrollWidth', { value: scrollWidth, configurable: true })
      Object.defineProperty(el, 'clientWidth', { value: clientWidth, configurable: true })
    }

    it('does nothing when onEndReached is not provided', () => {
      const { getByTestId } = render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} />)
      const scrollView = getByTestId('mock-scrollview')
      stubScrollMetrics(scrollView, 1000, 300)
      expect(() => {
        fireEvent.scroll(scrollView, { target: { scrollLeft: 650 } })
      }).not.toThrow()
    })

    it('calls onEndReached once the scroll position crosses the threshold', () => {
      const onEndReached = jest.fn()
      const { getByTestId } = render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} onEndReached={onEndReached} />)
      const scrollView = getByTestId('mock-scrollview')
      stubScrollMetrics(scrollView, 1000, 300)
      fireEvent.scroll(scrollView, { target: { scrollLeft: 650 } })
      expect(onEndReached).toHaveBeenCalledTimes(1)
    })

    it('does not call onEndReached while far from the end', () => {
      const onEndReached = jest.fn()
      const { getByTestId } = render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} onEndReached={onEndReached} />)
      const scrollView = getByTestId('mock-scrollview')
      stubScrollMetrics(scrollView, 1000, 300)
      fireEvent.scroll(scrollView, { target: { scrollLeft: 0 } })
      expect(onEndReached).not.toHaveBeenCalled()
    })
  })

  describe('handleCellPress', () => {
    it('calls onDayPress with the matching data point for a date with data', async () => {
      const onDayPress = jest.fn()
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} onDayPress={onDayPress} />)
      const cell = await screen.findByLabelText('2026-01-15: 3 events')
      fireEvent.click(cell)
      expect(onDayPress).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-01-15', value: 3 }), '2026-01-15')
    })

    it('calls onDayPress with null for a date with no data', async () => {
      const onDayPress = jest.fn()
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} onDayPress={onDayPress} />)
      const cell = await screen.findByLabelText('2026-01-16: 0 events')
      fireEvent.click(cell)
      expect(onDayPress).toHaveBeenCalledWith(null, '2026-01-16')
    })

    // A cell's press stops at its Pressable (as in React Native), so a tap selects the day and a second tap on it clears it
    it('calls onDayPress on every click, independent of tooltip open/dismiss state', async () => {
      const onDayPress = jest.fn()
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} onDayPress={onDayPress} />)
      const cell = await screen.findByLabelText('2026-01-15: 3 events')
      fireEvent.click(cell)
      fireEvent.click(cell)
      expect(onDayPress).toHaveBeenCalledTimes(2)
      expect(onDayPress).toHaveBeenNthCalledWith(1, expect.objectContaining({ date: '2026-01-15', value: 3 }), '2026-01-15')
      expect(onDayPress).toHaveBeenNthCalledWith(2, expect.objectContaining({ date: '2026-01-15', value: 3 }), '2026-01-15')
    })

    it('calls onDayPress with each date-specific point when different cells are clicked in sequence', async () => {
      const onDayPress = jest.fn()
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} onDayPress={onDayPress} />)
      const firstCell = await screen.findByLabelText('2026-01-15: 3 events')
      const secondCell = await screen.findByLabelText('2026-02-20: 12 events')
      fireEvent.click(firstCell)
      fireEvent.click(secondCell)
      expect(onDayPress).toHaveBeenNthCalledWith(1, expect.objectContaining({ date: '2026-01-15', value: 3 }), '2026-01-15')
      expect(onDayPress).toHaveBeenNthCalledWith(2, expect.objectContaining({ date: '2026-02-20', value: 12 }), '2026-02-20')
    })
  })

  describe('onSelectionChange', () => {
    it('reports a tapped day, and null when a second tap clears it', async () => {
      const onSelectionChange = jest.fn()
      render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} onSelectionChange={onSelectionChange} />)
      const cell = await screen.findByLabelText('2026-01-15: 3 events')
      fireEvent.click(cell)
      expect(onSelectionChange).toHaveBeenLastCalledWith('2026-01-15')
      fireEvent.click(cell)
      expect(onSelectionChange).toHaveBeenLastCalledWith(null)
      expect(onSelectionChange).toHaveBeenCalledTimes(2)
    })

    it('reports null when a tap elsewhere on the calendar dismisses the selection', async () => {
      const onSelectionChange = jest.fn()
      const { container } = render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} onSelectionChange={onSelectionChange} />)
      fireEvent.click(await screen.findByLabelText('2026-01-15: 3 events'))
      fireEvent.click(outside(container))
      expect(onSelectionChange).toHaveBeenLastCalledWith(null)
    })

    it('reports each new day, and says nothing until the selection changes', async () => {
      const onSelectionChange = jest.fn()
      const { container } = render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} onSelectionChange={onSelectionChange} />)
      await screen.findByLabelText('2026-01-15: 3 events')
      fireEvent.click(outside(container))
      expect(onSelectionChange).not.toHaveBeenCalled()
      fireEvent.click(await screen.findByLabelText('2026-01-15: 3 events'))
      fireEvent.click(await screen.findByLabelText('2026-02-20: 12 events'))
      expect(onSelectionChange.mock.calls).toEqual([['2026-01-15'], ['2026-02-20']])
    })
  })

  describe('selectedDate', () => {
    it('shows the day the host selects, and clears it when the host does', async () => {
      const { container, rerender } = render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} selectedDate='2026-02-20' />)
      await screen.findByLabelText('2026-02-20: 12 events')
      expect(container.textContent).toContain('12 events')
      rerender(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} selectedDate={null} />)
      expect(container.textContent).not.toContain('12 events')
    })

    it('reports taps without taking them, leaving the host to decide', async () => {
      const onSelectionChange = jest.fn()
      const { container } = render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} selectedDate={null} onSelectionChange={onSelectionChange} />)
      fireEvent.click(await screen.findByLabelText('2026-01-15: 3 events'))
      expect(onSelectionChange).toHaveBeenLastCalledWith('2026-01-15')
      expect(container.textContent).not.toContain('3 events')
    })

    it('asks for null on a second tap and on a tap elsewhere, and says nothing when nothing would change', async () => {
      const onSelectionChange = jest.fn()
      const { container, rerender } = render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} selectedDate='2026-01-15' onSelectionChange={onSelectionChange} />)
      fireEvent.click(await screen.findByLabelText('2026-01-15: 3 events'))
      expect(onSelectionChange).toHaveBeenLastCalledWith(null)
      fireEvent.click(outside(container))
      expect(onSelectionChange).toHaveBeenCalledTimes(2)
      rerender(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} selectedDate={null} onSelectionChange={onSelectionChange} />)
      fireEvent.click(outside(container))
      expect(onSelectionChange).toHaveBeenCalledTimes(2)
    })

    it("isn't reported back when the host changes it", async () => {
      const onSelectionChange = jest.fn()
      const { rerender } = render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} selectedDate='2026-01-15' onSelectionChange={onSelectionChange} />)
      await screen.findByLabelText('2026-01-15: 3 events')
      rerender(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} selectedDate={null} onSelectionChange={onSelectionChange} />)
      expect(onSelectionChange).not.toHaveBeenCalled()
    })
  })

  describe('dismissTooltip', () => {
    it("runs without throwing when the calendar's own Pressable is pressed directly", async () => {
      const { container } = render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} />)
      await screen.findByLabelText('2026-01-15: 3 events')
      expect(() => {
        fireEvent.click(outside(container))
      }).not.toThrow()
      expect(container.textContent).not.toContain('3 events')
    })
  })

  // Today, and the days startDate and endDate fall on, read on the device's clock or UTC's. Run the suite under TZ= to make
  // the UTC cases bite: each pair of moments sits half an hour either side of a UTC midnight, so in any zone off UTC one
  // of them falls on another local day
  describe('timeZone', () => {
    const TODAY_COLOR = '#ff00aa'
    const theme = { todayBorderColor: TODAY_COLOR, selectedBorderColor: '#00aaff' }
    const MAY_1 = new Date(Date.UTC(2026, 4, 1, 12))
    const MAY_20 = new Date(Date.UTC(2026, 4, 20, 12))
    // Each Rect as an element carrying its stroke, so the day holding today's outline can be read from its cell's label
    const outlinedDays = (container: HTMLElement) => Array.from(container.querySelectorAll(`[data-stroke="${TODAY_COLOR}"]`)).map((element) => element.closest('[aria-label]')?.getAttribute('aria-label'))
    // Draws the calendar on fake timers, letting in its cells (deferred to zero-delay timeouts where jsdom has no idle callback, the
    // weeks in view in the first and 4 more in each after it, two frames on)
    const draw = (ui: React.ReactElement) => {
      const utils = render(ui)
      for (let i = 0; i < 12; i++) act(() => jest.advanceTimersByTime(50))
      return utils
    }

    beforeEach(() => {
      jest.spyOn(svg, 'Rect').mockImplementation(((props: { stroke?: string }) => <i data-stroke={props.stroke} />) as never)
    })

    afterEach(() => {
      cleanup()
      jest.restoreAllMocks()
      jest.useRealTimers()
    })

    it.each([
      ['late on May 17', Date.UTC(2026, 4, 17, 23, 30), '2026-05-17'],
      ['early on May 18', Date.UTC(2026, 4, 18, 0, 30), '2026-05-18']
    ])('outlines the UTC date as today %s UTC with utc, and the local date by default', (_, now, utcToday) => {
      jest.useFakeTimers({ now })
      const { container, unmount } = draw(<Heatmap.Calendar data={[]} startDate={MAY_1} endDate={MAY_20} theme={theme} timeZone='utc' />)
      expect(outlinedDays(container)).toEqual([`${utcToday}: 0 events`])
      unmount()

      const local = draw(<Heatmap.Calendar data={[]} startDate={MAY_1} endDate={MAY_20} theme={theme} />)
      expect(outlinedDays(local.container)).toEqual([`${dateUtils.toDateString(new Date(now))}: 0 events`])
    })

    it('reads startDate and endDate as UTC days', async () => {
      // 00:30 UTC on May 3 is still May 2 west of Greenwich; 23:30 UTC on May 17 is already May 18 east of it
      render(<Heatmap.Calendar data={[]} startDate={new Date(Date.UTC(2026, 4, 3, 0, 30))} endDate={new Date(Date.UTC(2026, 4, 17, 23, 30))} timeZone='utc' />)
      expect(await screen.findByLabelText('2026-05-03: 0 events')).toBeTruthy()
      expect(screen.getByLabelText('2026-05-17: 0 events')).toBeTruthy()
      expect(screen.queryByLabelText('2026-05-02: 0 events')).toBeNull()
      expect(screen.queryByLabelText('2026-05-18: 0 events')).toBeNull()
    })

    // Today used to be read once, when WeekColumn's module loaded, so a calendar left open overnight kept the day the app
    // started on
    it.each([
      ['local', new Date(2026, 4, 17, 23, 59, 30).getTime()],
      ['utc', Date.UTC(2026, 4, 17, 23, 59, 30)]
    ] as const)('moves today on when drawn again after midnight on the %s clock', (timeZone, beforeMidnight) => {
      jest.useFakeTimers({ now: beforeMidnight })
      const { container, rerender } = draw(<Heatmap.Calendar data={[]} startDate={MAY_1} endDate={MAY_20} theme={theme} timeZone={timeZone} />)
      expect(outlinedDays(container)).toEqual(['2026-05-17: 0 events'])

      jest.setSystemTime(beforeMidnight + 60000)
      rerender(<Heatmap.Calendar data={[]} startDate={MAY_1} endDate={MAY_20} theme={theme} timeZone={timeZone} />)
      expect(outlinedDays(container)).toEqual(['2026-05-18: 0 events'])
    })

    it('pulses today as many times as todayPulses says', () => {
      const loop = jest.spyOn(Animated, 'loop')
      jest.useFakeTimers({ now: new Date(2026, 4, 17, 12) })
      draw(<Heatmap.Calendar data={[]} startDate={MAY_1} endDate={MAY_20} animated todayPulses={3} />)
      expect(loop.mock.calls.map(([, config]) => config)).toEqual([{ iterations: 3 }])
    })

    it('ends the default range on the UTC today, and moves it on with today', () => {
      jest.useFakeTimers({ now: Date.UTC(2026, 10, 11, 23, 30) })
      const { container, rerender } = draw(<Heatmap.Calendar data={[]} theme={theme} timeZone='utc' />)
      expect(outlinedDays(container)).toEqual(['2026-11-11: 0 events'])
      expect(screen.queryByLabelText('2026-11-12: 0 events')).toBeNull()
      expect(screen.getByLabelText('2025-11-12: 0 events')).toBeTruthy()
      expect(screen.queryByLabelText('2025-11-11: 0 events')).toBeNull()

      jest.setSystemTime(Date.UTC(2026, 10, 12, 0, 30))
      rerender(<Heatmap.Calendar data={[]} theme={theme} timeZone='utc' />)
      expect(outlinedDays(container)).toEqual(['2026-11-12: 0 events'])
      expect(screen.queryByLabelText('2025-11-12: 0 events')).toBeNull()
    })
  })

  describe('pressable', () => {
    beforeEach(() => feedback.mockClear())

    it('presses each day through it, and a tap elsewhere only while there is a selection to clear', async () => {
      const onDayPress = jest.fn()
      const { container } = render(<Heatmap.Calendar data={SAMPLE_DATA} startDate={FIXED_START} endDate={FIXED_END} onDayPress={onDayPress} pressable={FeedbackPressable} />)
      const cell = await screen.findByLabelText('2026-01-15: 3 events')
      fireEvent.mouseDown(outside(container))
      expect(feedback).not.toHaveBeenCalled()

      fireEvent.mouseDown(cell)
      fireEvent.click(cell)
      expect(feedback).toHaveBeenCalledTimes(1)
      expect(onDayPress).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-01-15' }), '2026-01-15')
      expect(container.textContent).toContain('3 events')

      fireEvent.mouseDown(outside(container))
      fireEvent.click(outside(container))
      expect(feedback).toHaveBeenCalledTimes(2)
      expect(container.textContent).not.toContain('3 events')
      fireEvent.mouseDown(outside(container))
      expect(feedback).toHaveBeenCalledTimes(2)
    })
  })
})
