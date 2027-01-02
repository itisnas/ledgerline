import { z } from 'zod'
import { Application, ApplicationSummary, ApplicationUpdate } from '../applications.ts'
import { DeclarationsAnswers } from '../declarations.ts'
import { DocumentsAnswers } from '../documents.ts'
import type { AnyEndpoint } from '../endpoint.ts'
import { PROBLEM_CODE } from '../problems.ts'
import { IdentityAnswers } from '../identity.ts'
import {
  BusinessProfileAnswers,
  COMPANY_SEARCH_LIMIT,
  COMPANY_SEARCH_MIN,
  CompanyDetailsAnswers,
  EntityTypeAnswers,
  RegisteredCompany,
} from '../onboarding.ts'
import { ID_CHECK_SECONDS, PersonDetails } from '../people.ts'

/** Why an application can’t be changed: it isn’t theirs, or it is with compliance. */
const NOT_EDITABLE = [PROBLEM_CODE.application_not_found, PROBLEM_CODE.application_not_editable]

/** Onboarding applications, from the first draft to being sent for review. */
export const applicationEndpoints = {
  applications: {
    method: 'GET',
    path: '/applications',
    access: 'signed_in',
    summary: 'A summary of every application the signed-in user has started.',
    response: z.array(ApplicationSummary),
  } satisfies AnyEndpoint,
  application: {
    method: 'GET',
    path: '/applications/:id',
    access: 'signed_in',
    summary: 'One of the signed-in user’s applications.',
    errors: [PROBLEM_CODE.application_not_found],
    response: Application,
  } satisfies AnyEndpoint,
  startApplication: {
    method: 'POST',
    path: '/applications',
    access: 'signed_in',
    creates: true,
    summary:
      'Start an application, as a `draft`, for a new entity, called “New entity” until its details are filled in.',
    errors: [PROBLEM_CODE.clients_only],
    response: Application,
  } satisfies AnyEndpoint,
  updateApplication: {
    method: 'PATCH',
    path: '/applications/:id',
    access: 'signed_in',
    summary: 'Change the application itself: for now, its entity’s name, while it is a draft.',
    body: ApplicationUpdate,
    errors: [...NOT_EDITABLE, PROBLEM_CODE.application_already_sent],
    response: Application,
  } satisfies AnyEndpoint,
  saveEntityType: {
    method: 'PUT',
    path: '/applications/:id/sections/entity-type',
    access: 'signed_in',
    versioned: true,
    summary: 'Save Section 1, Entity type, complete or not.',
    body: EntityTypeAnswers,
    errors: NOT_EDITABLE,
    response: Application,
  } satisfies AnyEndpoint,
  saveCompanyDetails: {
    method: 'PUT',
    path: '/applications/:id/sections/company-details',
    access: 'signed_in',
    versioned: true,
    summary:
      'Save Section 2, Company details, complete or not. Picked from Companies House, the registered details are the register’s, whatever the body says.',
    body: CompanyDetailsAnswers,
    errors: [...NOT_EDITABLE, PROBLEM_CODE.company_not_registered],
    response: Application,
  } satisfies AnyEndpoint,
  saveBusinessProfile: {
    method: 'PUT',
    path: '/applications/:id/sections/business-profile',
    access: 'signed_in',
    versioned: true,
    summary: 'Save Section 3, Business profile, complete or not.',
    body: BusinessProfileAnswers,
    errors: NOT_EDITABLE,
    response: Application,
  } satisfies AnyEndpoint,
  addPerson: {
    method: 'POST',
    path: '/applications/:id/people',
    access: 'signed_in',
    creates: true,
    summary: 'Add a director, owner or signatory to Section 4, People. Their ID check starts `not_sent`.',
    body: PersonDetails,
    errors: [...NOT_EDITABLE, PROBLEM_CODE.person_invalid],
    response: Application,
  } satisfies AnyEndpoint,
  updatePerson: {
    method: 'PUT',
    path: '/applications/:id/people/:personId',
    access: 'signed_in',
    versioned: true,
    summary: 'Change a person’s details.',
    body: PersonDetails,
    errors: [...NOT_EDITABLE, PROBLEM_CODE.person_not_found, PROBLEM_CODE.person_invalid],
    response: Application,
  } satisfies AnyEndpoint,
  removePerson: {
    method: 'DELETE',
    path: '/applications/:id/people/:personId',
    access: 'signed_in',
    versioned: true,
    summary: 'Take a person off the application.',
    errors: [...NOT_EDITABLE, PROBLEM_CODE.person_not_found, PROBLEM_CODE.cannot_remove_yourself],
    response: Application,
  } satisfies AnyEndpoint,
  sendIdCheck: {
    method: 'POST',
    path: '/applications/:id/people/:personId/id-check',
    access: 'signed_in',
    summary: `Email a person their ID check link: \`link_sent\`, then \`verified\` (or \`failed\`, per Demo controls) ${ID_CHECK_SECONDS} seconds later.`,
    errors: [
      ...NOT_EDITABLE,
      PROBLEM_CODE.person_not_found,
      PROBLEM_CODE.cannot_send_yourself_id_check,
      PROBLEM_CODE.id_check_under_way,
      PROBLEM_CODE.id_check_verified,
    ],
    response: Application,
  } satisfies AnyEndpoint,
  saveDocuments: {
    method: 'PUT',
    path: '/applications/:id/sections/documents',
    access: 'signed_in',
    versioned: true,
    summary:
      'Save Section 6, Documents, complete or not: upload or remove one. Each is a JPG, PNG or PDF, up to 10 MB.',
    body: DocumentsAnswers,
    errors: [...NOT_EDITABLE, PROBLEM_CODE.file_not_accepted],
    response: Application,
  } satisfies AnyEndpoint,
  saveIdentity: {
    method: 'PUT',
    path: '/applications/:id/sections/identity',
    access: 'signed_in',
    versioned: true,
    summary:
      'Save Section 5, Verify your identity, before it is submitted. A passport has no back. Each file is a JPG, PNG or PDF, up to 10 MB.',
    body: IdentityAnswers,
    errors: [
      ...NOT_EDITABLE,
      PROBLEM_CODE.id_check_under_way,
      PROBLEM_CODE.id_check_verified,
      PROBLEM_CODE.file_not_accepted,
    ],
    response: Application,
  } satisfies AnyEndpoint,
  submitIdentity: {
    method: 'POST',
    path: '/applications/:id/identity',
    access: 'signed_in',
    summary: `Submit the signed-in user’s identity check: \`submitted\`, then \`verified\` (or \`failed\`, per Demo controls) ${ID_CHECK_SECONDS} seconds later. \`id_check_incomplete\` names what’s still missing.`,
    errors: [
      ...NOT_EDITABLE,
      PROBLEM_CODE.id_check_under_way,
      PROBLEM_CODE.id_check_verified,
      PROBLEM_CODE.id_check_incomplete,
    ],
    response: Application,
  } satisfies AnyEndpoint,
  saveDeclarations: {
    method: 'PUT',
    path: '/applications/:id/sections/declarations',
    access: 'signed_in',
    versioned: true,
    summary: 'Save Section 7’s declarations, confirmed or not: `complete` once all three are confirmed.',
    body: DeclarationsAnswers,
    errors: NOT_EDITABLE,
    response: Application,
  } satisfies AnyEndpoint,
  submitApplication: {
    method: 'POST',
    path: '/applications/:id/submit',
    access: 'signed_in',
    summary:
      'Send the application to compliance: it becomes `submitted`, and so does its entity. `sections_incomplete` names the sections left.',
    errors: [...NOT_EDITABLE, PROBLEM_CODE.application_already_sent, PROBLEM_CODE.sections_incomplete],
    response: Application,
  } satisfies AnyEndpoint,
  resubmitApplication: {
    method: 'POST',
    path: '/applications/:id/resubmit',
    access: 'signed_in',
    summary: 'Send an application compliance sent back to its reviewer again: `in_review`, with its requests closed.',
    errors: [
      ...NOT_EDITABLE,
      PROBLEM_CODE.application_not_sent_back,
      PROBLEM_CODE.requests_unanswered,
      PROBLEM_CODE.sections_incomplete,
    ],
    response: Application,
  } satisfies AnyEndpoint,
  searchCompaniesHouse: {
    method: 'GET',
    path: '/companies-house/search',
    access: 'signed_in',
    query: z.strictObject({ q: z.string() }),
    summary: `Companies on the register whose name or number matches q, at most ${COMPANY_SEARCH_LIMIT}. q is at least ${COMPANY_SEARCH_MIN} letters.`,
    errors: [PROBLEM_CODE.search_too_short],
    response: z.array(RegisteredCompany),
  } satisfies AnyEndpoint,
}
