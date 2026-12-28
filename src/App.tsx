const handleSubmitOrder = async (
    order: Omit<OrderRecord, 'createdAtMs' | 'source'>,
    waText: string,
    saveToCloud: boolean
  ): Promise<string | null> => {
    try {
      localStorage.setItem(PROFILE_NAME_KEY, order.customerName);
      localStorage.setItem(PROFILE_PHONE_KEY, order.phone);
      setLocalName(order.customerName);
      setLocalPhone(order.phone);
    } catch {
      // ignore
    }

    let cloudSaved = false;
    let savedOwnerUid: string | null = null;
    let activeUser = user || auth.currentUser;

    if (saveToCloud && !activeUser) {
      try {
        activeUser = await ensureBuyerAuth();
        setUser(activeUser);
      } catch (err) {
        console.warn('Anonymous sign-in gagal:', err);
        showToast('Sesi tamu gagal dibuat, cek Anonymous Auth di Firebase.');
      }
    }

    if (saveToCloud && activeUser) {
      const payload: Record<string, unknown> = {
        ...order,
        ownerUid: activeUser.uid,
        isGuest: Boolean(activeUser.isAnonymous),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (payload.paymentMethod === undefined) delete payload.paymentMethod;
      if (payload.qrisPaymentStatus === undefined) delete payload.qrisPaymentStatus;
      if (payload.qrisClaimedAtMs === undefined) delete payload.qrisClaimedAtMs;
      if (payload.qrisVerifiedAtMs === undefined) delete payload.qrisVerifiedAtMs;
      if (payload.qrisVerifiedByUid === undefined) delete payload.qrisVerifiedByUid;

      try {
        await setDoc(doc(db, 'orders', order.orderId), payload);
        cloudSaved = true;
        savedOwnerUid = activeUser.uid;
      } catch (err: unknown) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : 'unknown';
        console.error('Cloud order save fallback to local:', err);
        showToast(`Gagal simpan server (${code}), lanjut ke WA.`);
      }
    }

    if (!cloudSaved) {
      const nextLocal: OrderRecord[] = [
        { ...order, createdAtMs: Date.now(), source: 'local' as const },
        ...localOrders,
      ].slice(0, 30);
      setLocalOrders(nextLocal);
      saveLocalOrders(nextLocal);
    }

    setOrderModalOpen(false);
    setOrderPrefill(null);
    setSuccessInfo({
      open: true,
      orderId: order.orderId,
      priceRaw: order.priceRaw,
      waText,
      savedToCloud: cloudSaved,
    });

    return savedOwnerUid;
  };