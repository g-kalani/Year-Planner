import { localStack } from '../support'

/** Looks the local keys up once; the test workers inherit them. */
export default function setup() { localStack() }
