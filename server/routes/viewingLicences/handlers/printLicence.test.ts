import { Request, Response } from 'express'

import PrintLicenceRoutes from './printLicence'
import PrisonerService from '../../../services/prisonerService'
import QrCodeService from '../../../services/qrCodeService'
import LicenceService from '../../../services/licenceService'
import config from '../../../config'
import { Licence } from '../../../@types/licenceApiClientTypes'

const prisonerService = new PrisonerService(null, null) as jest.Mocked<PrisonerService>
const qrCodeService = new QrCodeService() as jest.Mocked<QrCodeService>
const licenceService = new LicenceService(null, null) as jest.Mocked<LicenceService>

const username = 'joebloggs'

describe('Route - print a licence', () => {
  const handler = new PrintLicenceRoutes(prisonerService, qrCodeService, licenceService)
  let req: Request
  let res: Response

  beforeEach(() => {
    jest.resetAllMocks()
    req = {} as unknown as Request
    prisonerService.getPrisonerImageData = jest.fn()
    qrCodeService.getQrCode = jest.fn()
    licenceService.getExclusionZoneImageData = jest.fn()
    licenceService.recordAuditEvent = jest.fn()

    res = {
      render: jest.fn(),
      redirect: jest.fn(),
      renderPDF: jest.fn(),
      locals: {
        user: { username },
        licence: {
          id: '1',
          kind: 'CRD',
          typeCode: 'AP',
          nomsId: 'A1234AA',
          lastName: 'Bloggs',
          cro: 'CRO',
          bookingNo: 'BOOKING',
          pnc: 'PNC',
          version: '1.0',
          prisonCode: 'MDI',
          prisonTelephone: '0114 2345232334',
          additionalLicenceConditions: [],
          additionalPssConditions: [],
          licenceVersion: '1.4',
        },
        qrCodesEnabled: false,
      },
    } as unknown as Response
  })

  describe('GET', () => {
    it('should render a HTML view of an AP licence', async () => {
      res.locals.licence.typeCode = 'AP'

      qrCodeService.getQrCode.mockResolvedValue('a QR code')

      await handler.preview(req, res)

      expect(res.render).toHaveBeenCalledWith('pages/licence/AP', {
        qrCode: null,
        htmlPrint: true,
        licence: res.locals.licence,
        exclusionZoneMapData: [],
        restrictionZoneMapData: [],
        eventExclusionZoneMapData: [],
        singleItemConditions: [],
        multipleItemConditions: [],
        isV4OrGreater: false,
        drugTestingConditionEnabled: false,
      })
      expect(licenceService.recordAuditEvent).toHaveBeenCalled()
      expect(qrCodeService.getQrCode).not.toHaveBeenCalled()
    })

    it('should render a HTML view of a PSS licence', async () => {
      res.locals.licence.typeCode = 'PSS'

      qrCodeService.getQrCode.mockResolvedValue('a QR code')

      await handler.preview(req, res)

      expect(res.render).toHaveBeenCalledWith('pages/licence/PSS', {
        qrCode: null,
        licence: res.locals.licence,
        htmlPrint: true,
        exclusionZoneMapData: [],
        restrictionZoneMapData: [],
        eventExclusionZoneMapData: [],
        singleItemConditions: [],
        multipleItemConditions: [],
        isV4OrGreater: false,
        drugTestingConditionEnabled: false,
      })
      expect(licenceService.recordAuditEvent).toHaveBeenCalled()
      expect(qrCodeService.getQrCode).not.toHaveBeenCalled()
    })

    it('should render a PDF view of an AP licence', async () => {
      res.locals.licence.typeCode = 'AP'

      const { licencesUrl, pdfOptions, watermark } = config.apis.gotenberg
      const { monitoringSupplierTelephone } = config

      const filename = `${res.locals.licence.nomsId}.pdf`
      const footerHtml = handler.getPdfFooter(res.locals.licence)

      qrCodeService.getQrCode.mockResolvedValue('a QR code')
      prisonerService.getPrisonerImageData.mockResolvedValue('-- base64 image data --')

      await handler.renderPdf(req, res)

      expect(res.renderPDF).toHaveBeenCalledWith(
        'pages/licence/AP',
        {
          licencesUrl,
          licence: res.locals.licence,
          imageData: '-- base64 image data --',
          qrCode: null,
          htmlPrint: false,
          watermark,
          licenceTemplateV2Enabled: false,
          singleItemConditions: [],
          multipleItemConditions: [],
          exclusionZoneMapData: [],
          restrictionZoneMapData: [],
          eventExclusionZoneMapData: [],
          isV4OrGreater: false,
          prisonTelephone: '0114 2345232334',
          monitoringSupplierTelephone,
          finalThirdEnabled: false,
          drugTestingConditionEnabled: false,
        },
        { filename, pdfOptions: { headerHtml: null, footerHtml, ...pdfOptions } },
      )

      expect(licenceService.recordAuditEvent).toHaveBeenCalled()
      expect(qrCodeService.getQrCode).not.toHaveBeenCalled()
      expect(footerHtml).toMatch(/Version No:.+1.4/)
      expect(footerHtml).toMatch(/CRO.*CRO/)
    })

    it('should print N/A for a null CRO on the PDF view of an AP licence', async () => {
      res.locals.licence.typeCode = 'AP'
      res.locals.licence.cro = null

      const { licencesUrl, pdfOptions, watermark } = config.apis.gotenberg
      const { monitoringSupplierTelephone } = config

      const filename = `${res.locals.licence.nomsId}.pdf`
      const footerHtml = handler.getPdfFooter(res.locals.licence)

      qrCodeService.getQrCode.mockResolvedValue('a QR code')
      prisonerService.getPrisonerImageData.mockResolvedValue('-- base64 image data --')

      await handler.renderPdf(req, res)

      expect(res.renderPDF).toHaveBeenCalledWith(
        'pages/licence/AP',
        {
          licencesUrl,
          licence: res.locals.licence,
          imageData: '-- base64 image data --',
          qrCode: null,
          htmlPrint: false,
          watermark,
          licenceTemplateV2Enabled: false,
          singleItemConditions: [],
          multipleItemConditions: [],
          exclusionZoneMapData: [],
          restrictionZoneMapData: [],
          eventExclusionZoneMapData: [],
          isV4OrGreater: false,
          prisonTelephone: '0114 2345232334',
          monitoringSupplierTelephone,
          finalThirdEnabled: false,
          drugTestingConditionEnabled: false,
        },
        { filename, pdfOptions: { headerHtml: null, footerHtml, ...pdfOptions } },
      )

      expect(licenceService.recordAuditEvent).toHaveBeenCalled()
      expect(qrCodeService.getQrCode).not.toHaveBeenCalled()
      expect(footerHtml).toMatch(/Version No:.+1.4/)
      expect(footerHtml).toMatch(/CRO.*N\/A/)
    })

    it('should strip the minor version number off a varied licence', async () => {
      res.locals.licence.version = '3.0'

      const footerHtml = handler.getPdfFooter(res.locals.licence)
      expect(footerHtml).toMatch(/Version No:.+<\/span>/)
    })

    it('should render a PDF view of an AP licence with exclusion zone data', async () => {
      res.locals.licence.additionalLicenceConditions = [
        {
          id: 1,
          code: '0f9a20f4-35c7-4c77-8af8-f200f153fa11',
          text: 'some text',
          uploadSummary: [{ id: 1, description: 'Some words', fileSize: 0, uploadedTime: '' }],
          data: [{ field: 'outOfBoundArea', id: 0, sequence: 0, contributesToLicence: true }],
        },
      ]

      const { licencesUrl, pdfOptions, watermark } = config.apis.gotenberg
      const { monitoringSupplierTelephone } = config

      const filename = `${res.locals.licence.nomsId}.pdf`
      const footerHtml = handler.getPdfFooter(res.locals.licence)

      qrCodeService.getQrCode.mockResolvedValue('a QR code')
      prisonerService.getPrisonerImageData.mockResolvedValue('-- base64 image data --')
      licenceService.getExclusionZoneImageData.mockResolvedValue('base64 data')

      await handler.renderPdf(req, res)

      expect(res.renderPDF).toHaveBeenCalledWith(
        'pages/licence/AP',
        {
          licencesUrl,
          imageData: '-- base64 image data --',
          qrCode: null,
          htmlPrint: false,
          licence: res.locals.licence,
          watermark,
          licenceTemplateV2Enabled: false,
          singleItemConditions: [],
          multipleItemConditions: [
            [
              {
                code: '0f9a20f4-35c7-4c77-8af8-f200f153fa11',
                data: [
                  {
                    field: 'outOfBoundArea',
                    id: 0,
                    sequence: 0,
                    contributesToLicence: true,
                  },
                ],
                id: 1,
                text: 'some text',
                uploadSummary: [
                  {
                    description: 'Some words',
                    id: 1,
                    fileSize: 0,
                    uploadedTime: '',
                  },
                ],
              },
            ],
          ],
          exclusionZoneMapData: [
            {
              dataValue: {
                field: 'outOfBoundArea',
                contributesToLicence: true,
                id: 0,
                sequence: 0,
              },
              description: 'Some words',
              mapData: 'base64 data',
              text: 'some text',
              isEvent: false,
            },
          ],
          eventExclusionZoneMapData: [],
          restrictionZoneMapData: [],
          isV4OrGreater: false,
          prisonTelephone: '0114 2345232334',
          monitoringSupplierTelephone,
          finalThirdEnabled: false,
          drugTestingConditionEnabled: false,
        },
        { filename, pdfOptions: { headerHtml: null, footerHtml, ...pdfOptions } },
      )

      expect(licenceService.recordAuditEvent).toHaveBeenCalled()
      expect(qrCodeService.getQrCode).not.toHaveBeenCalled()
    })

    it('should render a PDF view of an AP licence with two exclusion zones and a restriction zone', async () => {
      res.locals.licence.additionalLicenceConditions = [
        {
          id: 1,
          code: '0f9a20f4-35c7-4c77-8af8-f200f153fa11',
          text: 'some text',
          uploadSummary: [{ id: 1, description: 'Some words', fileSize: 0, uploadedTime: '' }],
          data: [{ field: 'outOfBoundArea', id: 0, sequence: 0, contributesToLicence: true }],
        },
        {
          id: 2,
          code: '0f9a20f4-35c7-4c77-8af8-f200f153fa11',
          text: 'some text',
          uploadSummary: [{ id: 2, description: 'Some more words', fileSize: 0, uploadedTime: '' }],
          data: [{ field: 'outOfBoundArea', id: 0, sequence: 0, contributesToLicence: true }],
        },
        {
          id: 3,
          code: '005d70e4-a247-4f82-b8b3-6d294a0f5051',
          text: 'this is a restriction',
          uploadSummary: [{ id: 3, description: 'Some words about a restriction', fileSize: 0, uploadedTime: '' }],
          data: [{ field: 'outOfBoundArea', id: 0, sequence: 0, contributesToLicence: true }],
        },
        {
          id: 4,
          code: '99195049-f355-46fb-b7d8-aef87a1b19c5',
          text: 'this is an event exclusion',
          expandedText: 'this is an event exclusion with expanded text',
          uploadSummary: [{ id: 4, description: 'Some words about an event exclusion', fileSize: 0, uploadedTime: '' }],
          data: [
            { field: 'outOfBoundArea', id: 0, sequence: 0, contributesToLicence: true },
            { field: 'eventName', value: 'Event name', id: 0, sequence: 1, contributesToLicence: true },
          ],
        },
      ]

      res.locals.licence.version = '4.0'

      const { licencesUrl, pdfOptions, watermark } = config.apis.gotenberg
      const { monitoringSupplierTelephone } = config

      const filename = `${res.locals.licence.nomsId}.pdf`
      const footerHtml = handler.getPdfFooter(res.locals.licence)

      qrCodeService.getQrCode.mockResolvedValue('a QR code')
      prisonerService.getPrisonerImageData.mockResolvedValue('-- base64 image data --')
      licenceService.getExclusionZoneImageData.mockResolvedValue('base64 data')

      await handler.renderPdf(req, res)

      expect(res.renderPDF).toHaveBeenCalledWith(
        'pages/licence/AP',
        {
          licencesUrl,
          imageData: '-- base64 image data --',
          qrCode: null,
          htmlPrint: false,
          watermark,
          licenceTemplateV2Enabled: false,
          licence: res.locals.licence,
          singleItemConditions: [],
          multipleItemConditions: [
            [
              {
                code: '0f9a20f4-35c7-4c77-8af8-f200f153fa11',
                data: [
                  {
                    field: 'outOfBoundArea',
                    id: 0,
                    sequence: 0,
                    contributesToLicence: true,
                  },
                ],
                id: 1,
                text: 'some text',
                uploadSummary: [
                  {
                    description: 'Some words',
                    id: 1,
                    fileSize: 0,
                    uploadedTime: '',
                  },
                ],
              },
              {
                code: '0f9a20f4-35c7-4c77-8af8-f200f153fa11',
                data: [
                  {
                    field: 'outOfBoundArea',
                    id: 0,
                    sequence: 0,
                    contributesToLicence: true,
                  },
                ],
                id: 2,
                text: 'some text',
                uploadSummary: [
                  {
                    description: 'Some more words',
                    id: 2,
                    fileSize: 0,
                    uploadedTime: '',
                  },
                ],
              },
            ],
            [
              {
                code: '005d70e4-a247-4f82-b8b3-6d294a0f5051',
                data: [
                  {
                    contributesToLicence: true,
                    field: 'outOfBoundArea',
                    id: 0,
                    sequence: 0,
                  },
                ],
                id: 3,
                text: 'this is a restriction',
                uploadSummary: [
                  {
                    description: 'Some words about a restriction',
                    fileSize: 0,
                    id: 3,
                    uploadedTime: '',
                  },
                ],
              },
            ],
            [
              {
                code: '99195049-f355-46fb-b7d8-aef87a1b19c5',
                data: [
                  {
                    contributesToLicence: true,
                    field: 'outOfBoundArea',
                    id: 0,
                    sequence: 0,
                  },
                  {
                    contributesToLicence: true,
                    field: 'eventName',
                    value: 'Event name',
                    id: 0,
                    sequence: 1,
                  },
                ],
                id: 4,
                text: 'this is an event exclusion',
                expandedText: 'this is an event exclusion with expanded text',
                uploadSummary: [
                  {
                    description: 'Some words about an event exclusion',
                    fileSize: 0,
                    id: 4,
                    uploadedTime: '',
                  },
                ],
              },
            ],
          ],
          exclusionZoneMapData: [
            {
              dataValue: {
                field: 'outOfBoundArea',
                contributesToLicence: true,
                id: 0,
                sequence: 0,
              },
              description: 'Some words',
              mapData: 'base64 data',
              text: 'some text',
              isEvent: false,
            },
            {
              dataValue: {
                field: 'outOfBoundArea',
                contributesToLicence: true,
                id: 0,
                sequence: 0,
              },
              description: 'Some more words',
              mapData: 'base64 data',
              text: 'some text',
              isEvent: false,
            },
          ],
          restrictionZoneMapData: [
            {
              dataValue: {
                contributesToLicence: true,
                field: 'outOfBoundArea',
                id: 0,
                sequence: 0,
              },
              description: 'Some words about a restriction',
              mapData: 'base64 data',
              text: 'this is a restriction',
              isEvent: false,
            },
          ],
          eventExclusionZoneMapData: [
            {
              dataValue: {
                contributesToLicence: true,
                field: 'outOfBoundArea',
                id: 0,
                sequence: 0,
              },
              description: 'Some words about an event exclusion',
              mapData: 'base64 data',
              text: 'this is an event exclusion',
              expandedText: 'this is an event exclusion with expanded text',
              isEvent: true,
              eventName: 'Event name',
            },
          ],
          isV4OrGreater: true,
          prisonTelephone: '0114 2345232334',
          monitoringSupplierTelephone,
          finalThirdEnabled: false,
          drugTestingConditionEnabled: false,
        },
        { filename, pdfOptions: { headerHtml: null, footerHtml, ...pdfOptions } },
      )

      expect(licenceService.recordAuditEvent).toHaveBeenCalled()
      expect(qrCodeService.getQrCode).not.toHaveBeenCalled()
    })

    it('should render a PDF view of an AP licence with a QR code', async () => {
      res.locals.licence.typeCode = 'AP'
      res.locals.qrCodesEnabled = true

      const { licencesUrl, pdfOptions, watermark } = config.apis.gotenberg
      const { monitoringSupplierTelephone } = config

      const filename = `${res.locals.licence.nomsId}.pdf`
      const footerHtml = handler.getPdfFooter(res.locals.licence)

      qrCodeService.getQrCode.mockResolvedValue('a QR code')
      prisonerService.getPrisonerImageData.mockResolvedValue('-- base64 image data --')

      await handler.renderPdf(req, res)

      expect(res.renderPDF).toHaveBeenCalledWith(
        'pages/licence/AP',
        {
          licencesUrl,
          licence: res.locals.licence,
          imageData: '-- base64 image data --',
          qrCode: 'a QR code',
          htmlPrint: false,
          watermark,
          licenceTemplateV2Enabled: false,
          singleItemConditions: [],
          multipleItemConditions: [],
          exclusionZoneMapData: [],
          restrictionZoneMapData: [],
          eventExclusionZoneMapData: [],
          isV4OrGreater: false,
          prisonTelephone: '0114 2345232334',
          monitoringSupplierTelephone,
          finalThirdEnabled: false,
          drugTestingConditionEnabled: false,
        },
        { filename, pdfOptions: { headerHtml: null, footerHtml, ...pdfOptions } },
      )

      expect(licenceService.recordAuditEvent).toHaveBeenCalled()
      expect(qrCodeService.getQrCode).toHaveBeenCalled()
    })

    it('should render a HTML view of a HDC AP licence', async () => {
      res.locals.licence.kind = 'HDC'
      res.locals.licence.typeCode = 'AP'

      qrCodeService.getQrCode.mockResolvedValue('a QR code')

      await handler.preview(req, res)

      expect(res.render).toHaveBeenCalledWith('pages/licence/HDC_AP', {
        qrCode: null,
        licence: res.locals.licence,
        htmlPrint: true,
        exclusionZoneMapData: [],
        singleItemConditions: [],
        multipleItemConditions: [],
        restrictionZoneMapData: [],
        eventExclusionZoneMapData: [],
        isV4OrGreater: false,
        drugTestingConditionEnabled: false,
      })
      expect(licenceService.recordAuditEvent).toHaveBeenCalled()
      expect(qrCodeService.getQrCode).not.toHaveBeenCalled()
    })

    it('should render a PDF view of a HDC AP licence', async () => {
      res.locals.licence.kind = 'HDC'
      res.locals.licence.typeCode = 'AP'

      const { licencesUrl, pdfOptions, watermark } = config.apis.gotenberg
      const { monitoringSupplierTelephone } = config

      const filename = `${res.locals.licence.nomsId}.pdf`
      const footerHtml = handler.getPdfFooter(res.locals.licence)

      qrCodeService.getQrCode.mockResolvedValue('a QR code')
      prisonerService.getPrisonerImageData.mockResolvedValue('-- base64 image data --')

      await handler.renderPdf(req, res)

      expect(res.renderPDF).toHaveBeenCalledWith(
        'pages/licence/HDC_AP',
        {
          licencesUrl,
          licence: res.locals.licence,
          imageData: '-- base64 image data --',
          qrCode: null,
          htmlPrint: false,
          watermark,
          licenceTemplateV2Enabled: false,
          singleItemConditions: [],
          multipleItemConditions: [],
          exclusionZoneMapData: [],
          restrictionZoneMapData: [],
          eventExclusionZoneMapData: [],
          isV4OrGreater: false,
          prisonTelephone: '0114 2345232334',
          monitoringSupplierTelephone,
          finalThirdEnabled: false,
          drugTestingConditionEnabled: false,
        },
        { filename, pdfOptions: { headerHtml: null, footerHtml, ...pdfOptions } },
      )

      expect(licenceService.recordAuditEvent).toHaveBeenCalled()
      expect(qrCodeService.getQrCode).not.toHaveBeenCalled()
      expect(footerHtml).toMatch(/Version No:.+1.4/)
    })

    it('should render a HTML view of a HDC AP_PSS licence', async () => {
      res.locals.licence.kind = 'HDC'
      res.locals.licence.typeCode = 'AP_PSS'

      qrCodeService.getQrCode.mockResolvedValue('a QR code')

      await handler.preview(req, res)

      expect(res.render).toHaveBeenCalledWith('pages/licence/HDC_AP_PSS', {
        licence: res.locals.licence,
        qrCode: null,
        htmlPrint: true,
        exclusionZoneMapData: [],
        restrictionZoneMapData: [],
        eventExclusionZoneMapData: [],
        singleItemConditions: [],
        multipleItemConditions: [],
        drugTestingConditionEnabled: false,
        isV4OrGreater: false,
      })
      expect(licenceService.recordAuditEvent).toHaveBeenCalled()
      expect(qrCodeService.getQrCode).not.toHaveBeenCalled()
    })

    it('should render a PDF view of a HDC AP_PSS licence', async () => {
      res.locals.licence.kind = 'HDC'
      res.locals.licence.typeCode = 'AP_PSS'

      const { licencesUrl, pdfOptions, watermark } = config.apis.gotenberg
      const { monitoringSupplierTelephone } = config

      const filename = `${res.locals.licence.nomsId}.pdf`
      const footerHtml = handler.getPdfFooter(res.locals.licence)

      qrCodeService.getQrCode.mockResolvedValue('a QR code')
      prisonerService.getPrisonerImageData.mockResolvedValue('-- base64 image data --')

      await handler.renderPdf(req, res)

      expect(res.renderPDF).toHaveBeenCalledWith(
        'pages/licence/HDC_AP_PSS',
        {
          licencesUrl,
          imageData: '-- base64 image data --',
          qrCode: null,
          htmlPrint: false,
          watermark,
          licenceTemplateV2Enabled: false,
          singleItemConditions: [],
          multipleItemConditions: [],
          exclusionZoneMapData: [],
          restrictionZoneMapData: [],
          eventExclusionZoneMapData: [],
          licence: res.locals.licence,
          prisonTelephone: '0114 2345232334',
          monitoringSupplierTelephone,
          isV4OrGreater: false,
          drugTestingConditionEnabled: false,
          finalThirdEnabled: false,
        },
        { filename, pdfOptions: { headerHtml: null, footerHtml, ...pdfOptions } },
      )

      expect(licenceService.recordAuditEvent).toHaveBeenCalled()
      expect(qrCodeService.getQrCode).not.toHaveBeenCalled()
      expect(footerHtml).toMatch(/Version No:.+1.4/)
    })

    it('should render a HTML view of a HDC AP_PSS Variation licence', async () => {
      res.locals.licence.kind = 'HDC_VARIATION'
      res.locals.licence.typeCode = 'AP_PSS'

      qrCodeService.getQrCode.mockResolvedValue('a QR code')

      await handler.preview(req, res)

      expect(res.render).toHaveBeenCalledWith('pages/licence/HDC_AP_PSS', {
        qrCode: null,
        htmlPrint: true,
        exclusionZoneMapData: [],
        restrictionZoneMapData: [],
        eventExclusionZoneMapData: [],
        singleItemConditions: [],
        multipleItemConditions: [],
        licence: res.locals.licence,
        isV4OrGreater: false,
        drugTestingConditionEnabled: false,
      })
      expect(licenceService.recordAuditEvent).toHaveBeenCalled()
      expect(qrCodeService.getQrCode).not.toHaveBeenCalled()
    })

    it('should render a PDF view of a HDC AP_PSS variation licence', async () => {
      res.locals.licence.kind = 'HDC_VARIATION'
      res.locals.licence.typeCode = 'AP_PSS'

      const { licencesUrl, pdfOptions, watermark } = config.apis.gotenberg
      const { monitoringSupplierTelephone } = config

      const filename = `${res.locals.licence.nomsId}.pdf`
      const footerHtml = handler.getPdfFooter(res.locals.licence)

      qrCodeService.getQrCode.mockResolvedValue('a QR code')
      prisonerService.getPrisonerImageData.mockResolvedValue('-- base64 image data --')

      await handler.renderPdf(req, res)

      expect(res.renderPDF).toHaveBeenCalledWith(
        'pages/licence/HDC_AP_PSS',
        {
          licencesUrl,
          imageData: '-- base64 image data --',
          qrCode: null,
          htmlPrint: false,
          watermark,
          licenceTemplateV2Enabled: false,
          singleItemConditions: [],
          multipleItemConditions: [],
          exclusionZoneMapData: [],
          restrictionZoneMapData: [],
          eventExclusionZoneMapData: [],
          licence: res.locals.licence,
          isV4OrGreater: false,
          prisonTelephone: '0114 2345232334',
          monitoringSupplierTelephone,
          finalThirdEnabled: false,
          drugTestingConditionEnabled: false,
        },
        { filename, pdfOptions: { headerHtml: null, footerHtml, ...pdfOptions } },
      )

      expect(licenceService.recordAuditEvent).toHaveBeenCalled()
      expect(qrCodeService.getQrCode).not.toHaveBeenCalled()
      expect(footerHtml).toMatch(/Version No:.+1.4/)
    })

    it('returns v2 template path for CRD AP licences', () => {
      config.licenceTemplateV2Enabled = true
      const licence = { kind: 'CRD', typeCode: 'AP' } as Licence
      expect(handler.getTemplateForLicence(licence)).toBe('v2/AP')
      config.licenceTemplateV2Enabled = false
    })

    it('returns footer with v2 format containing fullname, prison number and CRN', () => {
      config.licenceTemplateV2Enabled = true
      const licence = {
        forename: 'John',
        surname: 'Bloggs',
        nomsId: 'A1234AA',
        crn: 'CRN123',
        bookingNo: 'BOOKING123',
        cro: 'CRO123',
        pnc: 'PNC123',
        prisonDescription: 'HMP Sheffield',
        typeCode: 'AP',
        id: 1,
        version: '1.4',
        prisonCode: 'SHF',
        licenceVersion: '1.4',
      } as Licence

      const footerHtml = handler.getPdfFooter(licence)

      expect(footerHtml).toContain('John Bloggs | Prison number: <span>A1234AA</span> | CRN: <span>CRN123</span>')
      expect(footerHtml).toContain('Page <span class="pageNumber"></span> of <span class="totalPages"></span>')
      expect(footerHtml).not.toContain('Booking No')
      expect(footerHtml).not.toContain('CRO No')
      expect(footerHtml).not.toContain('PNC ID')
      expect(footerHtml).not.toContain('Version No')
      config.licenceTemplateV2Enabled = false
    })

    it('handles fullname formatting correctly with title case', () => {
      config.licenceTemplateV2Enabled = true
      const licence = {
        forename: 'john',
        surname: 'bloggs',
        nomsId: 'A1234AA',
        bookingNo: 'BOOKING123',
        cro: 'CRO123',
        pnc: 'PNC123',
        prisonDescription: 'HMP Sheffield',
        typeCode: 'AP',
        id: 1,
        version: '1.4',
        prisonCode: 'SHF',
        licenceVersion: '1.4',
      } as Licence

      const footerHtml = handler.getPdfFooter(licence)

      expect(footerHtml).toContain('John Bloggs | Prison number:')
      config.licenceTemplateV2Enabled = false
    })

    it('returns v1 footer for HDC licences even when v2 is enabled', () => {
      config.licenceTemplateV2Enabled = true
      const licence = {
        forename: 'John',
        surname: 'Bloggs',
        nomsId: 'A1234AA',
        bookingNo: 'BOOKING123',
        cro: 'CRO123',
        pnc: 'PNC123',
        prisonDescription: 'HMP Sheffield',
        typeCode: 'AP',
        kind: 'HDC',
        id: 1,
        version: '1.4',
        prisonCode: 'SHF',
        licenceVersion: '1.4',
      } as Licence

      const footerHtml = handler.getPdfFooter(licence)

      expect(footerHtml).toContain('Prison No:')
      expect(footerHtml).toContain('Booking No:')
      expect(footerHtml).toContain('CRO No:')
      expect(footerHtml).toContain('PNC ID:')
      expect(footerHtml).toContain('Version No:')
      expect(footerHtml).not.toContain('John Bloggs | Prison number:')
      config.licenceTemplateV2Enabled = false
    })

    it('returns v1 footer for HDC licences even when v2 is enabled', () => {
      config.licenceTemplateV2Enabled = true
      const licence = {
        forename: 'John',
        surname: 'Bloggs',
        nomsId: 'A1234AA',
        bookingNo: 'BOOKING123',
        cro: 'CRO123',
        pnc: 'PNC123',
        prisonDescription: 'HMP Sheffield',
        typeCode: 'AP',
        kind: 'HDC',
        id: 1,
        version: '1.4',
        prisonCode: 'SHF',
        licenceVersion: '1.4',
      } as Licence

      const footerHtml = handler.getPdfFooter(licence)

      expect(footerHtml).toContain('Prison No:')
      expect(footerHtml).toContain('Booking No:')
      expect(footerHtml).toContain('CRO No:')
      expect(footerHtml).toContain('PNC ID:')
      expect(footerHtml).toContain('Version No:')
      expect(footerHtml).not.toContain('John Bloggs | Prison number:')
      config.licenceTemplateV2Enabled = false
    })
  })

  describe('getTemplateForLicenceType', () => {
    it('returns typeCode for CRD licences', () => {
      const licence = { kind: 'CRD', typeCode: 'AP' } as Licence
      expect(handler.getTemplateForLicence(licence)).toBe('AP')
    })

    it('returns typeCode for HARD_STOP licences', () => {
      const licence = { kind: 'HARD_STOP', typeCode: 'PSS' } as Licence
      expect(handler.getTemplateForLicence(licence)).toBe('PSS')
    })

    it('returns typeCode for VARIATION licences', () => {
      const licence = { kind: 'VARIATION', typeCode: 'AP_PSS' } as Licence
      expect(handler.getTemplateForLicence(licence)).toBe('AP_PSS')
    })

    it('adds an HDC prefix to typeCode for HDC licences', () => {
      const licence = { kind: 'HDC', typeCode: 'AP' } as Licence
      expect(handler.getTemplateForLicence(licence)).toBe('HDC_AP')
    })

    it('adds an HDC prefix to typeCode for HDC variation licences', () => {
      const licence = { kind: 'HDC_VARIATION', typeCode: 'AP_PSS' } as Licence
      expect(handler.getTemplateForLicence(licence)).toBe('HDC_AP_PSS')
    })
  })
})
