# Changing storage does not move files

When the operator switches the Active Storage Root (new hard disk), existing Segments stay where they were written. Each Segment row stores its Storage Root, and playback reads from that path.

Moving hundreds of gigabytes in a background job is slow, failure-prone, and unnecessary. Abandoned files would disappear from the UI. Multi-root playback keeps history visible with no copy.
