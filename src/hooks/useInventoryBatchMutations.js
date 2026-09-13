import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { inventoryApi } from '../api/inventoryApi';
import { formatNumber } from '../utils/formatters';

/**
 * Batch mutations share one invalidation set (spec §40): after any quantity
 * or status change every relevant view — table, detail, FIFO queue, used
 * items, stats and the item-level stock rollup — refetches immediately.
 */
export default function useInventoryBatchMutations({ onDone } = {}) {
  const queryClient = useQueryClient();

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['inventory-batches'] }),
      queryClient.invalidateQueries({ queryKey: ['inventory-batch'] }),
      queryClient.invalidateQueries({ queryKey: ['fifo-queue'] }),
      queryClient.invalidateQueries({ queryKey: ['used-items'] }),
      queryClient.invalidateQueries({ queryKey: ['batch-transactions'] }),
      queryClient.invalidateQueries({ queryKey: ['inventory-stats'] }),
      queryClient.invalidateQueries({ queryKey: ['items'] }),
    ]);
    await onDone?.();
  };

  const dispatchMutation = useMutation({
    mutationFn: ({ id, ...payload }) => inventoryApi.dispatchBatch(id, payload),
    onSuccess: async (data) => {
      toast.success(`Dispatched ${formatNumber(data.transaction?.quantity ?? 0)} units`);
      await invalidateAll();
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'Unable to dispatch'),
  });

  const useMutationHook = useMutation({
    mutationFn: ({ id, ...payload }) => inventoryApi.useBatch(id, payload),
    onSuccess: async (data) => {
      toast.success(`Used ${formatNumber(data.transaction?.quantity ?? 0)} units`);
      await invalidateAll();
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'Unable to record usage'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...payload }) => inventoryApi.updateInventoryBatch(id, payload),
    onSuccess: async () => {
      toast.success('Inventory updated');
      await invalidateAll();
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'Unable to update inventory'),
  });

  const completeMutation = useMutation({
    mutationFn: (id) => inventoryApi.completeBatch(id),
    onSuccess: async () => {
      toast.success('Batch completed and moved to used items');
      await invalidateAll();
    },
    onError: (error) => toast.error(error?.response?.data?.error?.message || 'Unable to complete batch'),
  });

  return { dispatchMutation, useMutation: useMutationHook, updateMutation, completeMutation };
}
