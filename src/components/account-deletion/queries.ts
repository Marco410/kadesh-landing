import { gql } from "@apollo/client";

/** Anonymizes the signed-in account (kadesh-back: `graphql/customs/mutations/account/deleteMyAccount.ts`). */
export const DELETE_MY_ACCOUNT_MUTATION = gql`
  mutation DeleteMyAccount($confirm: String!) {
    deleteMyAccount(confirm: $confirm) {
      success
      message
    }
  }
`;

export interface DeleteMyAccountResponse {
  deleteMyAccount: { success: boolean; message: string };
}

export interface DeleteMyAccountVariables {
  confirm: string;
}
