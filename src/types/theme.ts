// Scrollbar track colors resolved from the theme.
export type ScrollbarTrackOptions = {
  backgroundColor: string
  foregroundColor: string
}
// Full scrollbox styling bundle consumed by every scrollable pane.
export type ScrollProps = {
  wrapperOptions: {
    backgroundColor: string
  }
  viewportOptions: {
    backgroundColor: string
  }
  contentOptions: {
    backgroundColor: string
    [key: string]: unknown
  }
  horizontalScrollbarOptions: {
    showArrows: boolean
    height: number
    trackOptions: ScrollbarTrackOptions
  }
  verticalScrollbarOptions: {
    showArrows: boolean
    width: number
    trackOptions: ScrollbarTrackOptions
  }
}
