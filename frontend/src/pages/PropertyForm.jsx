import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Save, PlusCircle, Sparkles, Building2, Eye, ShieldAlert, X, Upload } from 'lucide-react';
import { getAuthHeaders } from '../utils/auth.js';

const MAX_FILE_SIZE = 3 * 1024 * 1024;
const MAX_FILES = 13;
const MIN_FILES = 3;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function PropertyFormPage({ editingPropertyId, user, onBack }) {
  const isEditMode = !!editingPropertyId;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('Flat');
  const [rent, setRent] = useState('');
  const [deposit, setDeposit] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [bedrooms, setBedrooms] = useState('2');
  const [bathrooms, setBathrooms] = useState('2');
  const [furnished, setFurnished] = useState('Semi-Furnished');
  const [contactNumber, setContactNumber] = useState(user?.phone || '');
  const [status, setStatus] = useState('Available');

  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previewUrls, setPreviewUrls] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [removedImageIds, setRemovedImageIds] = useState([]);

  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(false);
  // Set when the listing itself cannot be loaded (not signed in, or not the
  // owner). The form is not rendered in that case.
  const [loadError, setLoadError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [touched, setTouched] = useState({});

  const firstErrorRef = useRef(null);

  useEffect(() => {
    if (isEditMode) {
      fetchPropertyDetails();
    }
  }, [editingPropertyId]);

  useEffect(() => {
    return () => {
      previewUrls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [previewUrls]);

  const fetchPropertyDetails = async () => {
    try {
      setFetchLoading(true);
      setLoadError('');
      // Owner-management endpoint: returns the listing contact number to the
      // owner only, since the public property endpoint hides contact details.
      const response = await fetch(`/api/properties/${editingPropertyId}/manage`, {
        headers: {
          ...getAuthHeaders()
        }
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch property details.');
      }

      setTitle(data.title);
      setDescription(data.description);
      setType(data.type);
      setRent(data.rent.toString());
      setDeposit(data.deposit.toString());
      setCity(data.city);
      setAddress(data.address);
      setBedrooms(data.bedrooms.toString());
      setBathrooms(data.bathrooms.toString());
      setFurnished(data.furnished);
      setContactNumber(data.contactNumber);
      setStatus(data.status);

      const imageUrls = (data.images || []).map(img => ({
        id: img.replace('/api/images/', ''),
        url: img
      }));
      setExistingImages(imageUrls);
    } catch (err) {
      setLoadError(err.message || 'Could not load property data.');
    } finally {
      setFetchLoading(false);
    }
  };

  const validateField = (name, value) => {
    const errors = { ...fieldErrors };
    switch (name) {
      case 'title':
        if (!value || !value.trim()) errors.title = 'Property title is required.';
        else delete errors.title;
        break;
      case 'type':
        if (!value) errors.type = 'Property type is required.';
        else delete errors.type;
        break;
      case 'rent':
        if (value === '' || value === null || value === undefined) errors.rent = 'Rent is required.';
        else if (isNaN(Number(value)) || Number(value) < 0) errors.rent = 'Rent must be a valid positive number.';
        else delete errors.rent;
        break;
      case 'deposit':
        if (value === '' || value === null || value === undefined) errors.deposit = 'Deposit is required.';
        else if (isNaN(Number(value)) || Number(value) < 0) errors.deposit = 'Deposit must be a valid positive number.';
        else delete errors.deposit;
        break;
      case 'city':
        if (!value || !value.trim()) errors.city = 'City is required.';
        else delete errors.city;
        break;
      case 'address':
        if (!value || !value.trim()) errors.address = 'Full address is required.';
        else delete errors.address;
        break;
      case 'contactNumber':
        if (!value || !value.trim()) errors.contactNumber = 'Contact phone is required.';
        else delete errors.contactNumber;
        break;
      case 'bedrooms':
        if (!value) errors.bedrooms = 'Bedrooms is required.';
        else delete errors.bedrooms;
        break;
      case 'bathrooms':
        if (!value) errors.bathrooms = 'Bathrooms is required.';
        else delete errors.bathrooms;
        break;
      case 'images':
        if (!isEditMode && currentImageCount < MIN_FILES) {
          errors.images = `Please upload at least ${MIN_FILES} images.`;
        } else if (currentImageCount > MAX_FILES) {
          errors.images = `You can upload a maximum of ${MAX_FILES} images.`;
        } else {
          delete errors.images;
        }
        break;
      default:
        break;
    }
    setFieldErrors(errors);
    return !errors[name];
  };

  const validateForm = () => {
    const errors = {};
    if (!title || !title.trim()) errors.title = 'Property title is required.';
    if (!type) errors.type = 'Property type is required.';
    if (rent === '' || rent === null || rent === undefined) errors.rent = 'Rent is required.';
    else if (isNaN(Number(rent)) || Number(rent) < 0) errors.rent = 'Rent must be a valid positive number.';
    if (deposit === '' || deposit === null || deposit === undefined) errors.deposit = 'Deposit is required.';
    else if (isNaN(Number(deposit)) || Number(deposit) < 0) errors.deposit = 'Deposit must be a valid positive number.';
    if (!city || !city.trim()) errors.city = 'City is required.';
    if (!address || !address.trim()) errors.address = 'Full address is required.';
    if (!contactNumber || !contactNumber.trim()) errors.contactNumber = 'Contact phone is required.';
    if (!bedrooms) errors.bedrooms = 'Bedrooms is required.';
    if (!bathrooms) errors.bathrooms = 'Bathrooms is required.';

    if (!isEditMode && currentImageCount < MIN_FILES) {
      errors.images = `Please upload at least ${MIN_FILES} images.`;
    } else if (currentImageCount > MAX_FILES) {
      errors.images = `You can upload a maximum of ${MAX_FILES} images.`;
    }

    setFieldErrors(errors);
    setTouched({
      title: true,
      type: true,
      rent: true,
      deposit: true,
      city: true,
      address: true,
      contactNumber: true,
      bedrooms: true,
      bathrooms: true,
      images: true
    });
    return Object.keys(errors).length === 0;
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    const totalAfter = selectedFiles.length + files.length;

    if (totalAfter > MAX_FILES) {
      setFieldErrors(prev => ({
        ...prev,
        images: `You can select a maximum of ${MAX_FILES} images. Currently selected: ${selectedFiles.length}`
      }));
      setTouched(prev => ({ ...prev, images: true }));
      e.target.value = '';
      return;
    }

    const validFiles = [];
    const newPreviewUrls = [];
    const fileErrors = [];

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        fileErrors.push(`${file.name} is not a supported image format. Please use JPG, PNG, or WEBP.`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        fileErrors.push(`${file.name} exceeds the maximum size of ${MAX_FILE_SIZE / 1024 / 1024} MB.`);
        continue;
      }
      validFiles.push(file);
      newPreviewUrls.push(URL.createObjectURL(file));
    }

    if (validFiles.length > 0) {
      setSelectedFiles(prev => [...prev, ...validFiles]);
      setPreviewUrls(prev => [...prev, ...newPreviewUrls]);
    }

    if (fileErrors.length > 0) {
      setFieldErrors(prev => ({
        ...prev,
        images: fileErrors.join(' ')
      }));
      setTouched(prev => ({ ...prev, images: true }));
    } else {
      setFieldErrors(prev => {
        const next = { ...prev };
        if (!isEditMode && currentImageCount + validFiles.length >= MIN_FILES) {
          delete next.images;
        } else if (currentImageCount + validFiles.length > MAX_FILES) {
          next.images = `You can upload a maximum of ${MAX_FILES} images.`;
        }
        return next;
      });
      setTouched(prev => {
        const next = { ...prev };
        if (!isEditMode && currentImageCount + validFiles.length >= MIN_FILES) {
          delete next.images;
        }
        return next;
      });
    }

    e.target.value = '';
  };

  const removeSelectedFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setPreviewUrls(prev => {
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });

    if (currentImageCount - 1 < MIN_FILES && !isEditMode) {
      setFieldErrors(prev => ({
        ...prev,
        images: `At least ${MIN_FILES} images are required.`
      }));
      setTouched(prev => ({ ...prev, images: true }));
    }
  };

  const removeExistingImage = (imageId) => {
    setRemovedImageIds(prev => [...prev, imageId]);
    setExistingImages(prev => prev.filter(img => img.id !== imageId));

    if (currentImageCount - 1 < MIN_FILES && !isEditMode) {
      setFieldErrors(prev => ({
        ...prev,
        images: `At least ${MIN_FILES} images are required.`
      }));
      setTouched(prev => ({ ...prev, images: true }));
    }
  };

  const currentImageCount = existingImages.length + selectedFiles.length;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const isValid = validateForm();
    if (!isValid) {
      const firstErrorField = Object.keys(fieldErrors)[0];
      if (firstErrorField && firstErrorRef.current) {
        firstErrorRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstErrorRef.current.focus?.();
      }
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('type', type);
      formData.append('rent', rent);
      formData.append('deposit', deposit);
      formData.append('city', city);
      formData.append('address', address);
      formData.append('bedrooms', bedrooms);
      formData.append('bathrooms', bathrooms);
      formData.append('furnished', furnished);
      formData.append('contactNumber', contactNumber);
      formData.append('status', status);

      if (isEditMode && removedImageIds.length > 0) {
        formData.append('removedImages', JSON.stringify(removedImageIds));
      }

      selectedFiles.forEach(file => {
        formData.append('files', file);
      });

      const url = isEditMode ? `/api/properties/${editingPropertyId}` : '/api/properties/add';
      const method = isEditMode ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: formData
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Saving property failed.');
      }

      setSuccess(isEditMode ? 'Nest details updated successfully!' : 'New Nest listing added successfully!');

      setTimeout(() => {
        onBack();
      }, 1500);
    } catch (err) {
      setError(err.message || 'An error occurred while saving the listing.');
    } finally {
      setLoading(false);
    }
  };

  if (fetchLoading) {
    return (
      <div className="flex-grow flex items-center justify-center p-12 bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  // A listing that cannot be loaded (wrong owner, signed out, or deleted) never
  // gets an editable form - the backend rejects the save anyway.
  if (isEditMode && loadError) {
    return (
      <div className="flex-grow bg-slate-50 py-8 px-4 sm:px-6 lg:px-8" id="property-form-page">
        <div className="max-w-2xl mx-auto">
          <button
            onClick={onBack}
            className="mb-6 flex items-center space-x-1.5 text-slate-600 hover:text-orange-600 font-bold transition cursor-pointer"
            id="form-error-back-btn"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Dashboard</span>
          </button>

          <div className="bg-white rounded-3xl shadow-sm border border-slate-100/80 p-8 text-center space-y-4" id="property-form-load-error">
            <ShieldAlert className="h-10 w-10 text-rose-500 mx-auto" />
            <h1 className="font-extrabold text-lg text-slate-900">This listing cannot be edited</h1>
            <p className="text-sm text-slate-600 font-medium">{loadError}</p>
            <p className="text-xs text-slate-400 font-medium">
              Only the owner of a listing (or an admin) can open this page.
            </p>
            <button
              onClick={onBack}
              className="inline-block bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 px-6 rounded-xl transition cursor-pointer text-sm"
              id="form-error-dashboard-btn"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const renderFieldError = (fieldName) => {
    if (fieldErrors[fieldName]) {
      return (
        <p className="mt-1 text-xs text-rose-600 font-medium flex items-center space-x-1">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
          <span>{fieldErrors[fieldName]}</span>
        </p>
      );
    }
    return null;
  };

  const getInputClassName = (fieldName, baseClassName = "w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition") => {
    const isError = fieldErrors[fieldName] && touched[fieldName];
    return `${baseClassName} ${isError ? 'border-rose-300 focus:border-rose-500' : 'border-slate-200'}`;
  };

  return (
    <div className="flex-grow bg-slate-50 py-8 px-4 sm:px-6 lg:px-8" id="property-form-page">
      <div className="max-w-3xl mx-auto">

        <button
          onClick={onBack}
          className="mb-6 flex items-center space-x-1.5 text-slate-600 hover:text-orange-600 font-bold transition cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </button>

        <div className="bg-white rounded-3xl shadow-sm border border-slate-100/80 overflow-hidden">
          <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white px-6 py-5.5 flex items-center space-x-2">
            <Building2 className="h-6 w-6" />
            <div>
              <h1 className="font-extrabold text-lg">
                {isEditMode ? 'Edit Nest Listing Details' : 'Post New Rent Nest Listing'}
              </h1>
              <p className="text-orange-100 text-xs">Specify detailed parameters for prospective tenants.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">

            {Object.keys(fieldErrors).length > 0 && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl flex items-start space-x-2">
                <ShieldAlert className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
                <span>Please fix the highlighted fields.</span>
              </div>
            )}

            {error && Object.keys(fieldErrors).length === 0 && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl flex items-start space-x-2">
                <ShieldAlert className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm p-4 rounded-xl flex items-start space-x-2">
                <Sparkles className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                <span>{success}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              <div ref={fieldErrors.title ? firstErrorRef : null} className="flex flex-col space-y-1.5 md:col-span-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Property Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Spacious 2BHK Flat with Balcony"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    validateField('title', e.target.value);
                  }}
                  onBlur={(e) => {
                    setTouched(prev => ({ ...prev, title: true }));
                    validateField('title', e.target.value);
                  }}
                  className={getInputClassName('title')}
                  id="form-title-input"
                />
                {renderFieldError('title')}
              </div>

              <div className="flex flex-col space-y-1.5 md:col-span-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Description / Details</label>
                <textarea
                  placeholder="Describe your property. e.g. Close to metro station, semi-furnished, modular kitchen, gas pipe, family welcome, 24/7 security."
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition"
                  id="form-desc-input"
                />
              </div>

              <div ref={fieldErrors.type ? firstErrorRef : null} className="flex flex-col space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Property Type *</label>
                <select
                  value={type}
                  onChange={(e) => {
                    setType(e.target.value);
                    validateField('type', e.target.value);
                  }}
                  onBlur={(e) => {
                    setTouched(prev => ({ ...prev, type: true }));
                    validateField('type', e.target.value);
                  }}
                  className={getInputClassName('type', "w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition cursor-pointer")}
                  id="form-type-select"
                >
                  <option value="">Select Property Type</option>
                  <option value="House">House</option>
                  <option value="Flat">Flat</option>
                  <option value="Apartment">Apartment</option>
                  <option value="PG">Paying Guest (PG)</option>
                  <option value="Hostel">Hostel</option>
                </select>
                {renderFieldError('type')}
              </div>

              <div className="flex flex-col space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Furnishing Status *</label>
                <select
                  value={furnished}
                  onChange={(e) => setFurnished(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition cursor-pointer"
                  id="form-furnished-select"
                >
                  <option value="Furnished">Fully Furnished</option>
                  <option value="Semi-Furnished">Semi-Furnished</option>
                  <option value="Unfurnished">Unfurnished</option>
                </select>
              </div>

              <div ref={fieldErrors.rent ? firstErrorRef : null} className="flex flex-col space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Rent per month (₹) *</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 18000"
                  value={rent}
                  onChange={(e) => {
                    setRent(e.target.value);
                    validateField('rent', e.target.value);
                  }}
                  onBlur={(e) => {
                    setTouched(prev => ({ ...prev, rent: true }));
                    validateField('rent', e.target.value);
                  }}
                  className={getInputClassName('rent')}
                  id="form-rent-input"
                />
                {renderFieldError('rent')}
              </div>

              <div ref={fieldErrors.deposit ? firstErrorRef : null} className="flex flex-col space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Deposit Amount (₹) *</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 50000"
                  value={deposit}
                  onChange={(e) => {
                    setDeposit(e.target.value);
                    validateField('deposit', e.target.value);
                  }}
                  onBlur={(e) => {
                    setTouched(prev => ({ ...prev, deposit: true }));
                    validateField('deposit', e.target.value);
                  }}
                  className={getInputClassName('deposit')}
                  id="form-deposit-input"
                />
                {renderFieldError('deposit')}
              </div>

              <div ref={fieldErrors.city ? firstErrorRef : null} className="flex flex-col space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">City *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bangalore, Mumbai, Pune"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    validateField('city', e.target.value);
                  }}
                  onBlur={(e) => {
                    setTouched(prev => ({ ...prev, city: true }));
                    validateField('city', e.target.value);
                  }}
                  className={getInputClassName('city')}
                  id="form-city-input"
                />
                {renderFieldError('city')}
              </div>

              <div ref={fieldErrors.contactNumber ? firstErrorRef : null} className="flex flex-col space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Contact Phone *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. +91 99999 88888"
                  value={contactNumber}
                  onChange={(e) => {
                    setContactNumber(e.target.value);
                    validateField('contactNumber', e.target.value);
                  }}
                  onBlur={(e) => {
                    setTouched(prev => ({ ...prev, contactNumber: true }));
                    validateField('contactNumber', e.target.value);
                  }}
                  className={getInputClassName('contactNumber')}
                  id="form-contact-input"
                />
                {renderFieldError('contactNumber')}
              </div>

              <div ref={fieldErrors.address ? firstErrorRef : null} className="flex flex-col space-y-1.5 md:col-span-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Full Address *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Flat 301, Block C, Bellandur Lake Road"
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    validateField('address', e.target.value);
                  }}
                  onBlur={(e) => {
                    setTouched(prev => ({ ...prev, address: true }));
                    validateField('address', e.target.value);
                  }}
                  className={getInputClassName('address')}
                  id="form-address-input"
                />
                {renderFieldError('address')}
              </div>

              <div ref={fieldErrors.bedrooms ? firstErrorRef : null} className="flex flex-col space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Bedrooms *</label>
                <select
                  value={bedrooms}
                  onChange={(e) => {
                    setBedrooms(e.target.value);
                    validateField('bedrooms', e.target.value);
                  }}
                  onBlur={(e) => {
                    setTouched(prev => ({ ...prev, bedrooms: true }));
                    validateField('bedrooms', e.target.value);
                  }}
                  className={getInputClassName('bedrooms', "w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition cursor-pointer")}
                  id="form-bedrooms-select"
                >
                  <option value="">Select Bedrooms</option>
                  <option value="1">1 BHK / Single Room</option>
                  <option value="2">2 BHK</option>
                  <option value="3">3 BHK</option>
                  <option value="4">4+ BHK</option>
                </select>
                {renderFieldError('bedrooms')}
              </div>

              <div ref={fieldErrors.bathrooms ? firstErrorRef : null} className="flex flex-col space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Bathrooms *</label>
                <select
                  value={bathrooms}
                  onChange={(e) => {
                    setBathrooms(e.target.value);
                    validateField('bathrooms', e.target.value);
                  }}
                  onBlur={(e) => {
                    setTouched(prev => ({ ...prev, bathrooms: true }));
                    validateField('bathrooms', e.target.value);
                  }}
                  className={getInputClassName('bathrooms', "w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition cursor-pointer")}
                  id="form-bathrooms-select"
                >
                  <option value="">Select Bathrooms</option>
                  <option value="1">1 Bathroom</option>
                  <option value="2">2 Bathrooms</option>
                  <option value="3">3 Bathrooms</option>
                  <option value="4">4+ Bathrooms</option>
                </select>
                {renderFieldError('bathrooms')}
              </div>

              <div ref={fieldErrors.images ? firstErrorRef : null} className="flex flex-col space-y-1.5 md:col-span-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Property Images *</label>
                <p className="text-[10px] text-slate-400 font-medium">
                  Upload 3–13 images (JPEG, PNG, WEBP). Max 3 MB each.
                </p>

                <div className={`border rounded-xl p-4 bg-slate-50 ${fieldErrors.images ? 'border-rose-300' : 'border-slate-200'}`}>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleFileChange}
                    className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-orange-50 file:text-orange-700 hover:file:bg-orange-100 cursor-pointer"
                    id="form-images-input"
                  />

                  <div className="mt-3 flex items-center space-x-2 text-xs font-bold text-slate-600">
                    <Upload className="h-3.5 w-3.5 text-orange-500" />
                    <span>Images: {currentImageCount} / {MAX_FILES}</span>
                  </div>

                  {fieldErrors.images && (
                    <div className="mt-2 bg-rose-50 border border-rose-200 text-rose-700 text-xs p-2.5 rounded-lg flex items-start space-x-1.5">
                      <ShieldAlert className="h-3.5 w-3.5 text-rose-500 shrink-0 mt-0.5" />
                      <span>{fieldErrors.images}</span>
                    </div>
                  )}

                  {(existingImages.length > 0 || previewUrls.length > 0) && (
                    <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {existingImages.map((img) => (
                        <div key={img.id} className="relative group">
                          <img
                            src={img.url}
                            alt="Property"
                            className="w-full h-28 object-cover rounded-xl border border-slate-200"
                          />
                          <button
                            type="button"
                            onClick={() => removeExistingImage(img.id)}
                            className="absolute top-1 right-1 p-1 bg-rose-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                      {previewUrls.map((url, index) => (
                        <div key={index} className="relative group">
                          <img
                            src={url}
                            alt="Preview"
                            className="w-full h-28 object-cover rounded-xl border border-slate-200"
                          />
                          <button
                            type="button"
                            onClick={() => removeSelectedFile(index)}
                            className="absolute top-1 right-1 p-1 bg-rose-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col space-y-2 md:col-span-2 bg-orange-50/50 border border-orange-100/50 rounded-2xl p-4">
                <label className="text-xs font-bold text-orange-800 uppercase tracking-wider">Listing Availability Status *</label>
                <div className="flex items-center space-x-4">
                  <label className="inline-flex items-center text-sm font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="radio"
                      value="Available"
                      checked={status === 'Available'}
                      onChange={(e) => setStatus(e.target.value)}
                      className="form-radio text-orange-500 focus:ring-orange-500 h-4 w-4 mr-1.5"
                    />
                    Available for Rent
                  </label>
                  <label className="inline-flex items-center text-sm font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="radio"
                      value="Rented"
                      checked={status === 'Rented'}
                      onChange={(e) => setStatus(e.target.value)}
                      className="form-radio text-red-500 focus:ring-red-500 h-4 w-4 mr-1.5"
                    />
                    Rented (Mark as Unavailable)
                  </label>
                </div>
              </div>
            </div>

            <div className="flex space-x-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onBack}
                className="w-1/2 border border-slate-200 text-slate-600 font-bold py-3 rounded-xl hover:bg-slate-50 transition cursor-pointer text-sm text-center"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="w-1/2 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-bold py-3 rounded-xl shadow-md transition cursor-pointer flex items-center justify-center space-x-2 text-sm"
                id="form-submit-btn"
              >
                {isEditMode ? <Save className="h-4.5 w-4.5" /> : <PlusCircle className="h-4.5 w-4.5" />}
                <span>{loading ? 'Saving Listing...' : isEditMode ? 'Update Nest Listing' : 'Post Rent Listing'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
