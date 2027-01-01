import { z } from 'zod'
import { Application, ApplicationSummary, ApplicationUpdate } from '../applications.ts'
import { DeclarationsAnswers } from '../declarations.ts'
import { DocumentsAnswers } from '../documents.ts'
import type { AnyEndpoint } from '../endpoint.ts'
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
    summary: 'One of the signed-in user’s applications. 404 if it isn’t theirs.',
    response: Application,
  } satisfies AnyEndpoint,
  startApplication: {
    method: 'POST',
    path: '/applications',
    access: 'signed_in',
    summary:
      'Start an application, as a `draft`, for a new entity, called “New entity” until its details are filled in. 403 for compliance staff.',
    response: Application,
  } satisfies AnyEndpoint,
  updateApplication: {
    method: 'PATCH',
    path: '/applications/:id',
    access: 'signed_in',
    summary:
      'Change the application itself: for now, its entity’s name. 400 for a field a client can’t set; 409 for the name once it has been sent to compliance.',
    body: ApplicationUpdate,
    response: Application,
  } satisfies AnyEndpoint,
  saveEntityType: {
    method: 'PUT',
    path: '/applications/:id/sections/entity-type',
    access: 'signed_in',
    versioned: true,
    summary: 'Save Section 1, Entity type, complete or not. 409 once the application is with compliance.',
    body: EntityTypeAnswers,
    response: Application,
  } satisfies AnyEndpoint,
  saveCompanyDetails: {
    method: 'PUT',
    path: '/applications/:id/sections/company-details',
    access: 'signed_in',
    versioned: true,
    summary:
      'Save Section 2, Company details, complete or not. Picked from Companies House, the registered details are the register’s, whatever the body says. 422 for a company number not on the register; 409 once the application is with compliance.',
    body: CompanyDetailsAnswers,
    response: Application,
  } satisfies AnyEndpoint,
  saveBusinessProfile: {
    method: 'PUT',
    path: '/applications/:id/sections/business-profile',
    access: 'signed_in',
    versioned: true,
    summary: 'Save Section 3, Business profile, complete or not. 409 once the application is with compliance.',
    body: BusinessProfileAnswers,
    response: Application,
  } satisfies AnyEndpoint,
  addPerson: {
    method: 'POST',
    path: '/applications/:id/people',
    access: 'signed_in',
    summary:
      'Add a director, owner or signatory to Section 4, People. Their ID check starts `not_sent`. 409 once the application is with compliance.',
    body: PersonDetails,
    response: Application,
  } satisfies AnyEndpoint,
  updatePerson: {
    method: 'PUT',
    path: '/applications/:id/people/:personId',
    access: 'signed_in',
    versioned: true,
    summary: 'Change a person’s details. 404 if they aren’t on the application; 409 once it is with compliance.',
    body: PersonDetails,
    response: Application,
  } satisfies AnyEndpoint,
  removePerson: {
    method: 'DELETE',
    path: '/applications/:id/people/:personId',
    access: 'signed_in',
    versioned: true,
    summary: 'Take a person off the application. 409 for the signed-in user, or once it is with compliance.',
    response: Application,
  } satisfies AnyEndpoint,
  sendIdCheck: {
    method: 'POST',
    path: '/applications/:id/people/:personId/id-check',
    access: 'signed_in',
    summary: `Email a person their ID check link: \`link_sent\`, then \`verified\` (or \`failed\`, per Demo controls) ${ID_CHECK_SECONDS} seconds later. 409 for the signed-in user, or for a check that is under way or verified.`,
    response: Application,
  } satisfies AnyEndpoint,
  saveDocuments: {
    method: 'PUT',
    path: '/applications/:id/sections/documents',
    access: 'signed_in',
    versioned: true,
    summary:
      'Save Section 6, Documents, complete or not: upload or remove one. 422 for a file that isn’t a JPG, PNG or PDF, or is over 10 MB. 409 once the application is with compliance.',
    body: DocumentsAnswers,
    response: Application,
  } satisfies AnyEndpoint,
  saveIdentity: {
    method: 'PUT',
    path: '/applications/:id/sections/identity',
    access: 'signed_in',
    versioned: true,
    summary:
      'Save Section 5, Verify your identity, before it is submitted. A passport has no back. 422 for a file that isn’t JPG, PNG or PDF, or is over 10 MB; 409 once the check is submitted, or the application is with compliance.',
    body: IdentityAnswers,
    response: Application,
  } satisfies AnyEndpoint,
  submitIdentity: {
    method: 'POST',
    path: '/applications/:id/identity',
    access: 'signed_in',
    summary: `Submit the signed-in user’s identity check: \`submitted\`, then \`verified\` (or \`failed\`, per Demo controls) ${ID_CHECK_SECONDS} seconds later. 422 naming what’s still missing; 409 for a check that is under way or verified.`,
    response: Application,
  } satisfies AnyEndpoint,
  saveDeclarations: {
    method: 'PUT',
    path: '/applications/:id/sections/declarations',
    access: 'signed_in',
    versioned: true,
    summary:
      'Save Section 7’s declarations, confirmed or not: `complete` once all three are confirmed. 409 once the application is with compliance.',
    body: DeclarationsAnswers,
    response: Application,
  } satisfies AnyEndpoint,
  submitApplication: {
    method: 'POST',
    path: '/applications/:id/submit',
    access: 'signed_in',
    summary:
      'Send the application to compliance: it becomes `submitted`, and so does its entity. 422 naming the sections that aren’t complete; 409 once it is with compliance.',
    response: Application,
  } satisfies AnyEndpoint,
  resubmitApplication: {
    method: 'POST',
    path: '/applications/:id/resubmit',
    access: 'signed_in',
    summary:
      'Send an application compliance sent back to its reviewer again: `in_review`, with its requests closed. 422 while a request’s section still needs action; 409 unless it is waiting on more information.',
    response: Application,
  } satisfies AnyEndpoint,
  searchCompaniesHouse: {
    method: 'GET',
    path: '/companies-house/search',
    access: 'signed_in',
    query: z.strictObject({ q: z.string() }),
    summary: `Companies on the register whose name or number matches q, at most ${COMPANY_SEARCH_LIMIT}. 400 if q is shorter than ${COMPANY_SEARCH_MIN} letters.`,
    response: z.array(RegisteredCompany),
  } satisfies AnyEndpoint,
}
