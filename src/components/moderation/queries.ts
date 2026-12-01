import { gql } from '@apollo/client';

/** kadesh-back: `graphql/customs/mutations/moderation/moderation.ts`. Repeating an open report doesn't create another. */
export const REPORT_CONTENT_MUTATION = gql`
  mutation ReportContent($entityType: String!, $entityId: ID!, $reason: String!, $details: String) {
    reportContent(entityType: $entityType, entityId: $entityId, reason: $reason, details: $details)
  }
`;

export const BLOCK_USER_MUTATION = gql`
  mutation BlockUser($userId: ID!) {
    blockUser(userId: $userId)
  }
`;

export const UNBLOCK_USER_MUTATION = gql`
  mutation UnblockUser($userId: ID!) {
    unblockUser(userId: $userId)
  }
`;

/** Only the signed-in person's own blocks (access filter in the back). */
export const MY_BLOCKED_USERS_QUERY = gql`
  query MyBlockedUsers($take: Int!) {
    userBlocks(orderBy: { createdAt: desc }, take: $take) {
      id
      blocked {
        id
        name
        lastName
      }
    }
  }
`;
