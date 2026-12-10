import { describe, expect, it } from 'vitest'
import { mergeNames, splitNames } from './names'

describe('splitNames', () => {
  it('tách theo dòng, dấu phẩy, chấm phẩy và bỏ khoảng trắng', () => {
    expect(splitNames(' An, Bình\nChi ;Dũng\n\n , ')).toEqual(['An', 'Bình', 'Chi', 'Dũng'])
  })
})

describe('mergeNames', () => {
  it('thêm tên mới, bỏ tên đã có và tên lặp trong lần dán', () => {
    expect(mergeNames(['An'], 'An, Bình, Bình, Chi')).toEqual(['An', 'Bình', 'Chi'])
  })
})
