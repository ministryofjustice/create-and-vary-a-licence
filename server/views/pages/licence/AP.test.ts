import fs from 'fs'
import { templateRenderer } from '../../../utils/__testutils/templateTestUtils'
import type { Licence } from '../../../@types/licenceApiClientTypes'

const render = templateRenderer(fs.readFileSync('server/views/pages/licence/AP.njk').toString())

describe('Print an AP licence', () => {
  it('verify render of an AP licence', () => {
    const $ = render({
      licence: {
        id: 1,
        forename: 'John',
        surname: 'Smith',
        typeCode: 'AP',
        version: '1.0',
        prisonCode: 'MDI',
        appointmentPerson: 'Jack Frost',
        appointmentAddress: 'The Square, Area, Town, County, S12 3QD',
        appointmentTelephoneNumber: '07878 234566',
        standardLicenceConditions: [
          { code: '1', text: 'Standard 1' },
          { code: '2', text: 'Standard 2' },
          { code: '3', text: 'Standard 3' },
          { code: '4', text: 'Standard 4' },
          { code: '5', text: 'Standard 5' },
          { code: '6', text: 'Standard 6' },
          { code: '7', text: 'Standard 7' },
        ],
        additionalLicenceConditions: [
          {
            expandedText:
              'To comply with any requirements specified by your supervising officer for the purpose of ensuring that you address your drug and alcohol problems.',
          },
        ],
        bespokeConditions: [{ text: 'Bespoke condition 1' }],
      },
      qrCodesEnabled: false,
      singleItemConditions: [
        {
          expandedText:
            'To comply with any requirements specified by your supervising officer for the purpose of ensuring that you address your drug and alcohol problems.',
          uploadSummary: [],
        },
      ],
      multipleItemConditions: [],
    })

    // Check the page title contains the offender name
    expect($('title').text()).toContain('John Smith')

    // Check the licence header title contains the offender name
    expect($('#title').text()).toContain('John Smith')

    // Check the offender image is present
    expect($('#offender > #offender-image').length).toBe(1)

    // Check the objectives section is present - 3 paragraphs, 1 bullet-point list
    expect($('#objectives > p').length).toBe(3)
    expect($('#objectives > .bullet-point').length).toBe(1)

    // Check the supervision section is present with 2 bold dates
    expect($('#ap-dates > p > .bold').length).toBe(2)

    // Check the induction appointment is present with 3 paragraphs
    expect($('#induction > #meeting-details > p').length).toBe(3)

    // Check the release to other text is present
    expect($('#released-to-other').text()).toContain('Criminal Justice Act 2003')

    // Should be 7 standard, 1 additional and 1 bespoke conditions = 9 in total
    expect($('#ap-conditions > .condition').length).toBe(9)

    // Check the cancellation text is present
    expect($('#cancellation').text()).toContain('Criminal Justice Act 2003')

    // Check the recall text is present
    expect($('#recall').text()).toContain('Criminal Justice Act 2003')

    // Check the failure to comply text is present
    expect($('#failure-to-comply').text()).toContain('licence revoked')

    // Check the signature box and content are present
    expect($('.boxed > .signatures > p').length).toBe(6)
  })

  it('SED and LED render together on one line if they are the same', () => {
    const $ = render({
      licence: {
        licenceExpiryDate: '09/02/2022',
        sentenceEndDate: '09/02/2022',
      },
    })

    expect($('#offender > div > p:nth-child(2)').text().trim()).toBe(
      'Your licence and sentence expire on 9 February 2022',
    )
  })

  it('SED and LED render separately on different lines if they are different', () => {
    const $ = render({
      licence: {
        licenceExpiryDate: '08/02/2022',
        sentenceEndDate: '09/02/2022',
      },
    })

    expect($('#offender > div > p:nth-child(2)').text().trim()).toBe('Your licence expires on 8 February 2022')
    expect($('#offender > div > p:nth-child(3)').text().trim()).toBe('Your sentence expires on 9 February 2022')
  })
  describe('Appointment date rendering', () => {
    it('Should render specific date time', () => {
      const $ = render({
        licence: {
          appointmentTimeType: 'SPECIFIC_DATE_TIME',
          appointmentTime: '28/01/2023 10:30',
        } as Licence,
      })
      expect($('[data-qa="appointment-time"]').text().trim()).toBe('On Saturday 28 January 2023 at 10:30 am')
    })
    it('Should render next working day', () => {
      const $ = render({
        licence: {
          appointmentTimeType: 'NEXT_WORKING_DAY_2PM',
          appointmentTime: undefined,
        } as Licence,
      })
      expect($('[data-qa="appointment-time"]').text().trim()).toBe('By 2pm on the next working day after your release')
    })
    it('Should render immediate upon release', () => {
      const $ = render({
        licence: {
          appointmentTimeType: 'IMMEDIATE_UPON_RELEASE',
          appointmentTime: undefined,
        } as Licence,
      })
      expect($('[data-qa="appointment-time"]').text().trim()).toBe('Immediately after release')
    })
  })

  describe('Appointment person rendering', () => {
    it('should render Duty officer', () => {
      const $ = render({
        licence: {
          appointmentPersonType: 'DUTY_OFFICER',
        },
      })
      expect($('[data-qa="appointment-person"]').text().trim()).toBe('Duty officer')
    })

    it('should render Responsible Com', () => {
      const $ = render({
        licence: {
          appointmentPersonType: 'RESPONSIBLE_COM',
          responsibleComFullName: 'test user1',
        },
      })
      expect($('[data-qa="appointment-person"]').text().trim()).toBe('test user1')
    })

    it('should render someone at an approved premises or a different probation practitioner', () => {
      const $ = render({
        licence: {
          appointmentPersonType: 'SPECIFIC_PERSON',
          appointmentPerson: 'test user2',
        },
      })
      expect($('[data-qa="appointment-person"]').text().trim()).toBe('test user2')
    })
  })

  describe('No appointment needed rendering', () => {
    it('should render supervisor officer details', () => {
      const $ = render({
        licence: {
          appointmentAddress: 'The Square, Area, Town, County, S12 3QD',
          appointmentTelephoneNumber: '07878 234566',
          appointmentAlternativeTelephoneNumber: '07541 943732',
          appointmentPersonType: 'NO_APPOINTMENT_NEEDED',
          responsibleComFullName: 'test user1',
        },
        finalThirdEnabled: true,
      })
      expect($('[data-qa="supervising-officer"]').text().trim()).toBe('Your supervising officer is test user1.')
      expect($('[data-qa="contact-phone-number"]').text().trim()).toBe('Contact phone number: 07878 234566')
      expect($('[data-qa="alternative-contact-phone-number"]').text().trim()).toBe(
        'Alternative contact phone number: 07541 943732',
      )
    })

    it('should not render supervisor officer details if no com allocated', () => {
      const $ = render({
        licence: {
          appointmentAddress: 'The Square, Area, Town, County, S12 3QD',
          appointmentTelephoneNumber: '07878 234566',
          appointmentAlternativeTelephoneNumber: '07541 943732',
          appointmentPersonType: 'NO_APPOINTMENT_NEEDED',
          responsibleComFullName: null,
        },
        finalThirdEnabled: true,
      })
      expect($('[data-qa="supervising-officer"]').text().trim()).toBe(
        'You do not need to meet with a supervising officer after you are released.',
      )
      expect($('[data-qa="contact-phone-number"]').text().trim()).toBe('Contact phone number: 07878 234566')
      expect($('[data-qa="alternative-contact-phone-number"]').text().trim()).toBe(
        'Alternative contact phone number: 07541 943732',
      )
    })

    it('should not render supervisor officer details when final third not enabled', () => {
      const $ = render({
        licence: {
          appointmentAddress: 'The Square, Area, Town, County, S12 3QD',
          appointmentTelephoneNumber: '07878 234566',
          appointmentAlternativeTelephoneNumber: '07541 943732',
          appointmentPersonType: 'NO_APPOINTMENT_NEEDED',
          responsibleComFullName: 'test user1',
        },
        finalThirdEnabled: false,
      })
      expect($('[data-qa="supervising-officer"]').text().trim()).toBe('')
      expect($('[data-qa="contact-phone-number"]').text().trim()).toBe('')
      expect($('[data-qa="alternative-contact-phone-number"]').text().trim()).toBe('')
      expect($('[data-qa="appointment-person"]').text().trim()).toBe('')
    })
  })
  describe('Exclusion zones with no description should not have a blank page after the map page', () => {
    it('No description should result in no page break', () => {
      const $ = render({
        licence: { version: '4.1' },
        isV4OrGreater: true,
        exclusionZoneMapData: [{ isEvent: false }],
      })
      expect($('#exclusion-v4-description-break')).toHaveLength(0)
    })
  })

  describe('New line should be preserved in exclusion/restriction descriptions', () => {
    it.each([
      [false, 'exclusionZoneMapData', '#exclusion-zone'],
      [false, 'eventExclusionZoneMapData', '#exclusion-zone'],
      [true, 'exclusionZoneMapData', '#exclusion-zone'],
      [true, 'eventExclusionZoneMapData', '#event-exclusion-zone'],
    ])('preserves description newlines for V4=%s and %s', (isV4OrGreater, mapDataKey, selector) => {
      const $ = render({
        licence: { version: isV4OrGreater ? '4.1' : '1.0' },
        isV4OrGreater,
        [mapDataKey]: [
          {
            dataValue: { value: 'Test zone' },
            description: '  <strong>First line</strong>\nSecond line & third  ',
          },
        ],
      })

      const description = $(`${selector} .map-description`)

      expect(description).toHaveLength(1)
      expect(description.text().trim()).toBe('First line\nSecond line & third')
      expect(description.find('strong')).toHaveLength(0)
    })

    it('preserves newlines in restriction zone descriptions', () => {
      const $ = render({
        licence: { version: '4.1' },
        isV4OrGreater: true,
        restrictionZoneMapData: [
          {
            dataValue: { value: 'Test zone' },
            description: '  <strong>First line</strong>\nSecond line & third  ',
          },
        ],
      })

      const description = $('#restriction-zone .map-description')

      expect(description).toHaveLength(1)
      expect(description.text().trim()).toBe('First line\nSecond line & third')
      expect(description.find('strong')).toHaveLength(0)
    })
  })

  describe('Drug testing condition', () => {
    it('renders the heading and condition when visible', () => {
      const $ = render({ licence: {}, drugTestingConditionEnabled: true })

      expect($('#released-to-other #drug-testing-heading').text()).toBe('Drug testing')
      expect($('#drug-testing-heading').hasClass('bold')).toBe(true)
      expect($('#released-to-other #drug-testing-paragraph').text().replace(/\s+/g, ' ').trim()).toBe(
        'If asked, you must have a drug test, whether or not you have previously used drugs. You must not do anything to stop or interfere with this test.',
      )
    })

    it.each([false, undefined])('does not render the condition when visibility is %s', drugTestingConditionEnabled => {
      const $ = render({ licence: {}, drugTestingConditionEnabled })

      expect($('#drug-testing-heading')).toHaveLength(0)
      expect($('#drug-testing-paragraph')).toHaveLength(0)
    })
  })
})
