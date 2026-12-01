"use client";

import { useCallback, useMemo } from 'react';
import { useApolloClient, useMutation, useQuery } from '@apollo/client';
import { useUser } from 'kadesh/utils/UserContext';
import { BLOCKED_USERS_TAKE } from '../constants';
import { BLOCK_USER_MUTATION, MY_BLOCKED_USERS_QUERY, UNBLOCK_USER_MUTATION } from '../queries';
import type { ModerationAuthor, MyBlockedUsersResponse } from '../types';

const VARIABLES = { take: BLOCKED_USERS_TAKE };

/**
 * The signed-in person's blocks: one query per session (`cache-first`, shared by every comment
 * section and the profile). Blocking or unblocking fixes the cache by hand, so the comments of the
 * blocked person disappear at once without asking for the list again.
 */
export function useBlockedUsers() {
  const { user } = useUser();
  const client = useApolloClient();
  const { data, loading } = useQuery<MyBlockedUsersResponse>(MY_BLOCKED_USERS_QUERY, {
    variables: VARIABLES,
    skip: !user?.id,
    fetchPolicy: 'cache-first',
  });
  const [blockMutation, { loading: blocking }] = useMutation(BLOCK_USER_MUTATION);
  const [unblockMutation, { loading: unblocking }] = useMutation(UNBLOCK_USER_MUTATION);

  const blocks = useMemo(() => data?.userBlocks ?? [], [data]);
  const blockedIds = useMemo(
    () => new Set(blocks.map((row) => row.blocked?.id).filter((id): id is string => Boolean(id))),
    [blocks],
  );

  const updateCache = useCallback(
    (update: (rows: MyBlockedUsersResponse['userBlocks']) => MyBlockedUsersResponse['userBlocks']) => {
      client.cache.updateQuery<MyBlockedUsersResponse>(
        { query: MY_BLOCKED_USERS_QUERY, variables: VARIABLES },
        (current) => ({ userBlocks: update(current?.userBlocks ?? []) }),
      );
    },
    [client],
  );

  const block = useCallback(
    async (author: ModerationAuthor) => {
      await blockMutation({ variables: { userId: author.id } });
      updateCache((rows) =>
        rows.some((row) => row.blocked?.id === author.id)
          ? rows
          : [
              {
                __typename: 'UserBlock',
                // The mutation returns only a boolean; unblocking goes by the person's id.
                id: `local-${author.id}`,
                blocked: { __typename: 'User', id: author.id, name: author.name, lastName: author.lastName ?? null },
              } as MyBlockedUsersResponse['userBlocks'][number],
              ...rows,
            ],
      );
    },
    [blockMutation, updateCache],
  );

  const unblock = useCallback(
    async (userId: string) => {
      await unblockMutation({ variables: { userId } });
      updateCache((rows) => rows.filter((row) => row.blocked?.id !== userId));
    },
    [unblockMutation, updateCache],
  );

  return { blocks, blockedIds, loading, block, unblock, blocking, unblocking };
}
